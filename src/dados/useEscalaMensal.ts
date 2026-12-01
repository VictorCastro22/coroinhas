import { useEffect, useSyncExternalStore } from "react";
import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type DocumentSnapshot,
} from "firebase/firestore";
import db from "../../firebaseConfig";
import type { Celebracao, MissaBruta } from "../types/escala";
import { CONFISSOES_PADRAO } from "./confissoesPadrao";
import { limparParaGravar, paraMissasBrutas } from "./formato";
import { normalizarCelebracoes } from "./parser";

/**
 * FONTE ÚNICA DOS HORÁRIOS: Firestore -> escalas_mensais / mes_atual
 *   - campo "missas":     lista de missas + coroinhas_escalados (aceita também o texto JSON antigo)
 *   - campo "confissoes": texto JSON (ou lista) com confissões (opcional)
 * Leitura pública em tempo real; escrita só pelos mestres (Firebase Auth + firestore.rules),
 * sempre por transação para que duas pessoas editando ao mesmo tempo não se sobrescrevam.
 */
export const COLECAO = "escalas_mensais";
export const DOCUMENTO = "mes_atual";
export const COLECAO_BACKUPS = "escalas_backups";

export interface EstadoEscala {
  status: "carregando" | "pronto" | "erro";
  missas: Celebracao[];
  confissoes: Celebracao[];
  /** Missas brutas (com as alterações ainda sendo salvas já aplicadas). */
  missasBrutas: MissaBruta[];
  /** "servidor" = dados frescos; "cache" = última cópia salva no aparelho (offline). */
  origem: "servidor" | "cache" | null;
  confissoesDoFallback: boolean;
  avisos: string[];
  /** Quantas alterações estão sendo enviadas agora. */
  salvando: number;
  atualizadoEm: Date | null;
  atualizadoPor: string;
}

interface DadosBase {
  missas: MissaBruta[];
  confissoesBrutas: unknown;
  erroMissas?: string;
  origem: "servidor" | "cache" | null;
  atualizadoEm: Date | null;
  atualizadoPor: string;
}

export type Mutacao = (missas: MissaBruta[]) => MissaBruta[];

let base: DadosBase | null = null;
let falhou = false;
const pendentes: { token: number; fn: Mutacao }[] = [];
let estado: EstadoEscala = {
  status: "carregando",
  missas: [],
  confissoes: [],
  missasBrutas: [],
  origem: null,
  confissoesDoFallback: false,
  avisos: [],
  salvando: 0,
  atualizadoEm: null,
  atualizadoPor: "",
};
const ouvintes = new Set<() => void>();

/** Confissões mudam raramente: guarda o resultado para não recalcular a cada toque do mestre. */
let cacheConfissoes: { bruto: unknown; lista: Celebracao[]; fallback: boolean; avisos: string[] } | null = null;

function calcularConfissoes(bruto: unknown) {
  if (cacheConfissoes && cacheConfissoes.bruto === bruto) return cacheConfissoes;
  const avisos: string[] = [];
  const lidas = paraMissasBrutas(bruto);
  if (lidas.erro) avisos.push(`Campo "confissoes": ${lidas.erro}`);
  let lista = normalizarCelebracoes(lidas.missas, "confissao", avisos);
  const fallback = lista.length === 0;
  if (fallback) lista = normalizarCelebracoes(paraMissasBrutas(CONFISSOES_PADRAO).missas, "confissao", avisos);
  cacheConfissoes = { bruto, lista, fallback, avisos };
  return cacheConfissoes;
}

function recalcular() {
  if (!base) {
    if (falhou) {
      const conf = calcularConfissoes(null);
      estado = { ...estado, status: "erro", confissoes: conf.lista, confissoesDoFallback: true, salvando: pendentes.length };
    } else {
      estado = { ...estado, salvando: pendentes.length };
    }
  } else {
    const avisos: string[] = [];
    if (base.erroMissas) avisos.push(`Campo "missas": ${base.erroMissas}`);
    let brutas = base.missas;
    for (const p of pendentes) brutas = p.fn(brutas);
    const missas = normalizarCelebracoes(brutas, "missa", avisos);
    const conf = calcularConfissoes(base.confissoesBrutas);
    avisos.push(...conf.avisos);
    estado = {
      status: "pronto",
      missas,
      confissoes: conf.lista,
      missasBrutas: brutas,
      origem: base.origem,
      confissoesDoFallback: conf.fallback,
      avisos,
      salvando: pendentes.length,
      atualizadoEm: base.atualizadoEm,
      atualizadoPor: base.atualizadoPor,
    };
  }
  ouvintes.forEach((o) => o());
}

function lerSnapshot(snap: DocumentSnapshot): DadosBase {
  const dados: Record<string, unknown> = snap.exists() ? snap.data() : {};
  const lidas = paraMissasBrutas(dados.missas);
  const quando = dados.atualizado_em instanceof Timestamp ? dados.atualizado_em.toDate() : null;
  return {
    missas: lidas.missas,
    erroMissas: lidas.erro,
    confissoesBrutas: dados.confissoes,
    origem: snap.metadata.fromCache ? "cache" : "servidor",
    atualizadoEm: quando,
    atualizadoPor: typeof dados.atualizado_por === "string" ? dados.atualizado_por : "",
  };
}

const ref = () => doc(db, COLECAO, DOCUMENTO);

let iniciado = false;
function iniciar() {
  if (iniciado) return;
  iniciado = true;
  onSnapshot(
    ref(),
    { includeMetadataChanges: true },
    (snap) => {
      // Ignora o "eco" de escritas locais pendentes; a versão confirmada chega logo depois.
      if (snap.metadata.hasPendingWrites) return;
      base = lerSnapshot(snap);
      recalcular();
    },
    (erro) => {
      console.error("[escala] Erro ao ouvir a escala:", erro);
      if (!base) {
        falhou = true;
        recalcular();
      }
    },
  );
}

/** Força uma leitura no servidor (botão "atualizar"). */
export async function recarregarEscala(): Promise<void> {
  iniciar();
  try {
    base = lerSnapshot(await getDocFromServer(ref()));
    recalcular();
  } catch (erro) {
    console.warn("[escala] Não foi possível atualizar agora:", erro);
  }
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

/** Lê a escala do mês (em tempo real) e compartilha entre todas as telas. */
export function useEscalaMensal(): EstadoEscala {
  const atual = useSyncExternalStore(assinar, () => estado);
  useEffect(iniciar, []);
  return atual;
}

export function estadoAtual(): EstadoEscala {
  return estado;
}

/* ------------------------------------------------------------------ */
/* Escrita (somente coordenação)                                       */
/* ------------------------------------------------------------------ */

let autor = "";
/** Nome curto de quem está editando (gravado em "atualizado_por"). */
export function definirAutor(nome: string) {
  autor = nome;
}

export class ErroSalvar extends Error {}

function mensagemErro(e: unknown): string {
  const codigo = (e as { code?: string })?.code ?? "";
  if (codigo === "permission-denied") return "Sem permissão para salvar. Saia e entre de novo com uma conta de mestre.";
  if (codigo === "unavailable" || codigo === "deadline-exceeded" || !navigator.onLine)
    return "Sem conexão com a internet. A alteração não foi salva.";
  if (e instanceof ErroSalvar) return e.message;
  return "Não foi possível salvar. Tente de novo.";
}

function comLimiteDeTempo<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((ok, falha) => {
    const t = window.setTimeout(() => falha(new ErroSalvar("A conexão está lenta e a alteração não foi confirmada. Tente de novo.")), ms);
    p.then(
      (v) => {
        window.clearTimeout(t);
        ok(v);
      },
      (e) => {
        window.clearTimeout(t);
        falha(e);
      },
    );
  });
}

let seq = 0;

/**
 * Aplica uma alteração na lista de missas: aparece na hora na tela (otimista) e é gravada
 * por transação — se outra pessoa salvou algo no meio tempo, a alteração é refeita por cima
 * da versão mais nova, sem apagar o que a outra pessoa fez.
 * Rejeita com uma mensagem amigável em caso de falha (e a tela volta ao estado anterior).
 */
export async function aplicarMudanca(fn: Mutacao): Promise<void> {
  const token = ++seq;
  pendentes.push({ token, fn });
  recalcular();
  try {
    if (!navigator.onLine) throw new ErroSalvar("Sem conexão com a internet. A alteração não foi salva.");
    const gravado: { missas: MissaBruta[] | null } = { missas: null };
    await comLimiteDeTempo(
      runTransaction(db, async (tx) => {
        const snap = await tx.get(ref());
        const atuais = paraMissasBrutas(snap.exists() ? snap.data().missas : null).missas;
        gravado.missas = limparParaGravar(fn(atuais));
        tx.set(ref(), { missas: gravado.missas, atualizado_em: serverTimestamp(), atualizado_por: autor || "coordenação" }, { merge: true });
      }),
      25_000,
    );
    // Mostra já a versão gravada (o listener confirma em seguida).
    if (gravado.missas && base) base = { ...base, missas: gravado.missas, atualizadoEm: new Date(), atualizadoPor: autor };
  } catch (e) {
    console.error("[escala] Falha ao salvar:", e);
    throw new ErroSalvar(mensagemErro(e));
  } finally {
    const i = pendentes.findIndex((p) => p.token === token);
    if (i >= 0) pendentes.splice(i, 1);
    recalcular();
  }
}

/** Guarda uma cópia da escala atual em escalas_backups (antes de importações grandes). */
export async function salvarBackup(motivo: string): Promise<void> {
  const snap = await getDocFromServer(ref());
  if (!snap.exists()) return;
  const dados = snap.data();
  await addDoc(collection(db, COLECAO_BACKUPS), {
    missas: typeof dados.missas === "string" ? dados.missas : limparParaGravar(dados.missas ?? []),
    motivo,
    criado_em: serverTimestamp(),
    criado_por: autor || "coordenação",
  });
}
