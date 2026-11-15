import { useEffect, useSyncExternalStore } from "react";
import { doc, getDoc, getDocFromCache, type DocumentSnapshot } from "firebase/firestore";
import db from "../../firebaseConfig";
import type { Celebracao } from "../types/escala";
import { CONFISSOES_PADRAO } from "./confissoesPadrao";
import { lerListaBruta, normalizarCelebracoes } from "./parser";

/**
 * FONTE ÚNICA DOS HORÁRIOS: Firestore -> escalas_mensais / mes_atual
 *   - campo "missas":     texto JSON (ou lista) com missas + coroinhas_escalados
 *   - campo "confissoes": texto JSON (ou lista) com confissões (opcional)
 */
export const COLECAO = "escalas_mensais";
export const DOCUMENTO = "mes_atual";

export interface EstadoEscala {
  status: "carregando" | "pronto" | "erro";
  missas: Celebracao[];
  confissoes: Celebracao[];
  /** "servidor" = dados frescos; "cache" = última cópia salva no aparelho (offline). */
  origem: "servidor" | "cache" | null;
  confissoesDoFallback: boolean;
  avisos: string[];
}

let estado: EstadoEscala = {
  status: "carregando",
  missas: [],
  confissoes: [],
  origem: null,
  confissoesDoFallback: false,
  avisos: [],
};
const ouvintes = new Set<() => void>();
let carregando: Promise<void> | null = null;

function publicar(novo: EstadoEscala) {
  estado = novo;
  ouvintes.forEach((o) => o());
}

function processar(snap: DocumentSnapshot | null, origem: "servidor" | "cache"): EstadoEscala {
  const dados: Record<string, unknown> = snap?.exists() ? snap.data() : {};
  const avisos: string[] = [];

  const missasBrutas = lerListaBruta(dados.missas);
  if (missasBrutas.erro) avisos.push(`Campo "missas": ${missasBrutas.erro}`);
  const missas = normalizarCelebracoes(missasBrutas.itens, "missa", avisos);

  const confissoesBrutas = lerListaBruta(dados.confissoes);
  if (confissoesBrutas.erro) avisos.push(`Campo "confissoes": ${confissoesBrutas.erro}`);
  let confissoes = normalizarCelebracoes(confissoesBrutas.itens, "confissao", avisos);
  const confissoesDoFallback = confissoes.length === 0;
  if (confissoesDoFallback) confissoes = normalizarCelebracoes(CONFISSOES_PADRAO, "confissao", avisos);

  if (avisos.length) console.warn("[escala] Avisos ao ler escalas_mensais/mes_atual:\n" + avisos.join("\n"));
  return { status: "pronto", missas, confissoes, origem, confissoesDoFallback, avisos };
}

async function carregar(): Promise<void> {
  const ref = doc(db, COLECAO, DOCUMENTO);

  // 1) Mostra na hora o que já está salvo no aparelho (funciona offline).
  try {
    const salvo = await getDocFromCache(ref);
    if (estado.origem !== "servidor") publicar(processar(salvo, "cache"));
  } catch {
    /* nada salvo ainda */
  }

  // 2) Busca a versão mais recente no servidor.
  try {
    const snap = await getDoc(ref);
    publicar(processar(snap, snap.metadata.fromCache ? "cache" : "servidor"));
  } catch (erro) {
    console.error("[escala] Erro ao buscar a escala:", erro);
    if (estado.status === "carregando") {
      // Sem internet e sem cópia salva: ainda mostra as confissões padrão.
      publicar({ ...processar(null, "cache"), status: "erro" });
    }
  }
}

export function recarregarEscala(): Promise<void> {
  carregando = carregar().finally(() => {
    carregando = null;
  });
  return carregando;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

let iniciado = false;

/** Lê a escala do mês uma única vez e compartilha entre todas as telas. */
export function useEscalaMensal(): EstadoEscala {
  const atual = useSyncExternalStore(assinar, () => estado);

  useEffect(() => {
    if (!iniciado) {
      iniciado = true;
      void recarregarEscala();
      window.addEventListener("online", () => {
        if (!carregando) void recarregarEscala();
      });
    }
  }, []);

  return atual;
}
