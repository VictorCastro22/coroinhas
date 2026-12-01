import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Celebracao } from "../../../types/escala";
import { nomesPadres } from "../../../utils/compartilhar";

export interface Progresso {
  pessoas: number;
  vagas: number;
  comFuncao: number;
  semFuncao: number;
  completa: boolean;
}

export function progressoDe(m: Celebracao): Progresso {
  const pessoas = m.coroinhas.filter((c) => !c.vaga);
  const comFuncao = pessoas.filter((c) => c.funcao).length;
  const vagas = m.coroinhas.length - pessoas.length;
  return { pessoas: pessoas.length, vagas, comFuncao, semFuncao: pessoas.length - comFuncao, completa: vagas === 0 && comFuncao === pessoas.length && pessoas.length > 0 };
}

/** "Dom, 13/12" */
export function diaCurto(dataISO: string): string {
  const s = format(parseISO(dataISO), "EEE, dd/MM", { locale: ptBR }).replace(".", "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Domingo, 13 de dezembro" */
export function diaLongo(dataISO: string): string {
  const s = format(parseISO(dataISO), "EEEE, dd 'de' MMMM", { locale: ptBR });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function resumoMissa(m: Celebracao): string {
  return `${diaCurto(m.data)} · ${m.horaLabel} · ${m.local.nome}`;
}

export { nomesPadres };

/** Quantas vezes cada pessoa (chave) está escalada no mês da data informada. */
export function contagemPorPessoa(missas: Celebracao[], mesISO?: string): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const m of missas) {
    if (mesISO && !m.data.startsWith(mesISO)) continue;
    for (const c of m.coroinhas) if (!c.vaga && c.chave) mapa.set(c.chave, (mapa.get(c.chave) ?? 0) + 1);
  }
  return mapa;
}

/** Outras missas da pessoa no mesmo dia (para avisar choque de horário). */
export function mesmasDoDia(missas: Celebracao[], chave: string, data: string, excetoId: string): Celebracao[] {
  return missas.filter((m) => m.id !== excetoId && m.data === data && m.coroinhas.some((c) => !c.vaga && c.chave === chave));
}

/** Diferença em minutos entre duas missas do mesmo dia. */
export function distanciaMin(a: Celebracao, b: Celebracao): number {
  return Math.abs(a.inicio.getTime() - b.inicio.getTime()) / 60_000;
}
