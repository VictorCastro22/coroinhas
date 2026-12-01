import type { EscaladoBruto, MissaBruta } from "../types/escala";
import { chaveNatural, ehVaga, novaChave, novoIdMissa } from "./formato";
import { lerData, lerHora } from "./leitura";
import type { Mutacao } from "./useEscalaMensal";
import { normalizar } from "../utils/normalizar";

/**
 * Alterações puras sobre a lista de missas (recebem a versão mais nova do servidor e
 * devolvem a nova lista). Sempre localizam a missa pelo id e o coroinha pela chave `k`,
 * nunca pela posição — assim duas pessoas editando ao mesmo tempo não se atrapalham.
 */

function naMissa(id: string, fn: (m: MissaBruta) => MissaBruta | null): Mutacao {
  return (missas) =>
    missas.flatMap((m) => {
      if (m.id !== id) return [m];
      const nova = fn(m);
      return nova ? [nova] : [];
    });
}

function noEscalado(missaId: string, k: string, fn: (e: EscaladoBruto) => EscaladoBruto | null): Mutacao {
  return naMissa(missaId, (m) => ({
    ...m,
    coroinhas_escalados: m.coroinhas_escalados.flatMap((e) => {
      if (e.k !== k) return [e];
      const novo = fn(e);
      return novo ? [novo] : [];
    }),
  }));
}

export const definirFuncao = (missaId: string, k: string, funcao: string): Mutacao =>
  noEscalado(missaId, k, (e) => ({ ...e, funcao: funcao.trim() }));

export interface PessoaEscolhida {
  /** id do cadastro (src/dados/coroinhas.ts) ou undefined para nome livre. */
  id?: string;
  nome: string;
}

function pessoa(p: PessoaEscolhida): Pick<EscaladoBruto, "id" | "nome" | "vaga"> {
  return p.id ? { id: p.id, nome: p.nome, vaga: false } : { id: undefined, nome: p.nome.trim(), vaga: false };
}

/** Coloca uma pessoa no lugar de uma vaga (ou de outro coroinha), mantendo a função já escolhida. */
export const preencherPosicao = (missaId: string, k: string, p: PessoaEscolhida): Mutacao =>
  noEscalado(missaId, k, (e) => ({ ...e, ...pessoa(p) }));

/** Transforma a posição em vaga aberta (mantém a função, se houver). */
export const liberarPosicao = (missaId: string, k: string): Mutacao =>
  noEscalado(missaId, k, (e) => ({ k: e.k, vaga: true, nome: "", funcao: e.funcao ?? "" }));

export const removerPosicao = (missaId: string, k: string): Mutacao => noEscalado(missaId, k, () => null);

export const adicionarCoroinha = (missaId: string, p: PessoaEscolhida, k = novaChave()): Mutacao =>
  naMissa(missaId, (m) => ({ ...m, coroinhas_escalados: [...m.coroinhas_escalados, { k, ...pessoa(p), funcao: "" }] }));

export const adicionarVagas = (missaId: string, quantidade = 1): Mutacao =>
  naMissa(missaId, (m) => ({
    ...m,
    coroinhas_escalados: [
      ...m.coroinhas_escalados,
      ...Array.from({ length: quantidade }, () => ({ k: novaChave(), vaga: true, nome: "", funcao: "" })),
    ],
  }));

/** Move uma posição para cima/baixo na lista (ordem de exibição). */
export const moverPosicao = (missaId: string, k: string, delta: -1 | 1): Mutacao =>
  naMissa(missaId, (m) => {
    const lista = [...m.coroinhas_escalados];
    const i = lista.findIndex((e) => e.k === k);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= lista.length) return m;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    return { ...m, coroinhas_escalados: lista };
  });

export interface DadosMissa {
  data: string; // yyyy-MM-dd
  hora: string; // HH:mm
  local: string;
  padre: string;
  observacao: string;
  nota: string;
}

function horarioGravado(hora: string): string {
  const [h, m] = hora.split(":");
  return `${Number(h)}h${m && m !== "00" ? m : ""}`;
}

export const editarMissa = (missaId: string, d: DadosMissa): Mutacao =>
  naMissa(missaId, (m) => ({
    ...m,
    data: d.data,
    horario: horarioGravado(d.hora),
    local: d.local.trim(),
    padre: d.padre.trim(),
    observacao: d.observacao.trim(),
    nota: d.nota.trim(),
  }));

export function criarMissa(d: DadosMissa, vagas: number, id = novoIdMissa()): Mutacao {
  return (missas) => [
    ...missas,
    {
      id,
      data: d.data,
      horario: horarioGravado(d.hora),
      local: d.local.trim(),
      padre: d.padre.trim(),
      observacao: d.observacao.trim(),
      nota: d.nota.trim(),
      coroinhas_escalados: Array.from({ length: vagas }, () => ({ k: novaChave(), vaga: true, nome: "", funcao: "" })),
    },
  ];
}

export const excluirMissa = (missaId: string): Mutacao => (missas) => missas.filter((m) => m.id !== missaId);

/* ------------------------------------------------------------------ */
/* Importação                                                          */
/* ------------------------------------------------------------------ */

function chaveDe(m: MissaBruta): string | null {
  const data = lerData(m.data);
  const hora = lerHora(m.horario);
  return data && hora ? chaveNatural(data, hora, m.local) : null;
}

function mesmaPessoa(a: EscaladoBruto, b: EscaladoBruto): boolean {
  if (a.id && b.id) return a.id === b.id;
  return normalizar(a.nome) === normalizar(b.nome);
}

export interface ResumoMescla {
  novas: number;
  atualizadas: number;
  mantidas: number;
  removidas: number;
  funcoesPreservadas: number;
  /** Pessoas que estavam no site e não estão mais no PDF (sem vaga para mantê-las). */
  saidas: string[];
}

export type ModoImportacao = "mesclar" | "substituir";

export interface OpcoesImportacao {
  modo: ModoImportacao;
  /** Remove do site as missas anteriores a esta data (yyyy-MM-dd), se informada. */
  removerAntesDe?: string;
}

/**
 * Junta a escala importada com a que está no site.
 *  - "mesclar": missa igual (dia + hora + local) é atualizada preservando as funções já
 *    atribuídas e quem os mestres colocaram em vagas; missas que só existem no site ficam.
 *  - "substituir": apaga as missas do site no período importado e grava as novas.
 */
export function mesclarImportacao(atuais: MissaBruta[], novas: MissaBruta[], opcoes: OpcoesImportacao): { lista: MissaBruta[]; resumo: ResumoMescla } {
  const resumo: ResumoMescla = { novas: 0, atualizadas: 0, mantidas: 0, removidas: 0, funcoesPreservadas: 0, saidas: [] };
  const datasNovas = novas.map((m) => lerData(m.data)).filter((d): d is string => !!d).sort();
  const inicio = datasNovas[0];
  const fim = datasNovas[datasNovas.length - 1];

  let base = atuais.filter((m) => {
    const d = lerData(m.data);
    if (opcoes.removerAntesDe && d && d < opcoes.removerAntesDe) {
      resumo.removidas++;
      return false;
    }
    if (opcoes.modo === "substituir" && d && inicio && d >= inicio && d <= fim) {
      resumo.removidas++;
      return false;
    }
    return true;
  });

  if (opcoes.modo === "substituir") {
    resumo.novas = novas.length;
    resumo.mantidas = base.length;
    return { lista: idsUnicos([...base, ...novas]), resumo };
  }

  const porChave = new Map<string, MissaBruta>();
  for (const m of base) {
    const c = chaveDe(m);
    if (c && !porChave.has(c)) porChave.set(c, m);
  }
  const atualizadas = new Map<string, MissaBruta>();
  const acrescentar: MissaBruta[] = [];

  for (const nova of novas) {
    const c = chaveDe(nova);
    const antiga = c ? porChave.get(c) : undefined;
    if (!antiga || atualizadas.has(antiga.id)) {
      acrescentar.push(nova);
      resumo.novas++;
      continue;
    }
    resumo.atualizadas++;
    const usados = new Set<string>();
    const lista: EscaladoBruto[] = [];
    for (const e of nova.coroinhas_escalados.filter((x) => !ehVaga(x))) {
      const igual = antiga.coroinhas_escalados.find((a) => !ehVaga(a) && !usados.has(a.k!) && mesmaPessoa(a, e));
      if (igual) {
        usados.add(igual.k!);
        if (igual.funcao) resumo.funcoesPreservadas++;
        lista.push({ ...e, k: igual.k, funcao: igual.funcao || e.funcao });
      } else lista.push(e);
    }
    // Quem os mestres puseram no site em vagas continua, enquanto o PDF ainda tiver vaga.
    let vagas = nova.coroinhas_escalados.filter(ehVaga).length;
    for (const a of antiga.coroinhas_escalados) {
      if (ehVaga(a) || usados.has(a.k!)) continue;
      if (vagas > 0) {
        lista.push(a);
        vagas--;
      } else resumo.saidas.push(`${a.nome} (${nova.data.split("-").reverse().slice(0, 2).join("/")} ${nova.horario})`);
    }
    const vagasAntigas = antiga.coroinhas_escalados.filter(ehVaga);
    for (let i = 0; i < vagas; i++) lista.push(vagasAntigas[i] ?? { k: novaChave(), vaga: true, nome: "", funcao: "" });

    atualizadas.set(antiga.id, { ...antiga, ...nova, id: antiga.id, coroinhas_escalados: lista });
  }

  base = base.map((m) => atualizadas.get(m.id) ?? m);
  resumo.mantidas = base.length - atualizadas.size;
  return { lista: idsUnicos([...base, ...acrescentar]), resumo };
}

/** Garante ids únicos (ex.: missa editada de horário e depois reimportada do PDF). */
function idsUnicos(lista: MissaBruta[]): MissaBruta[] {
  const vistos = new Set<string>();
  return lista.map((m) => {
    let id = m.id;
    for (let n = 2; vistos.has(id); n++) id = `${m.id}-${n}`;
    vistos.add(id);
    return id === m.id ? m : { ...m, id };
  });
}
