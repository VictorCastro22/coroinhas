import type { Celebracao } from "../types/escala";

export interface OpcaoComunidade {
  chave: string;
  nome: string;
  total: number;
}

/** Comunidades presentes na escala, com a Matriz primeiro. */
export function comunidadesDe(lista: Celebracao[]): OpcaoComunidade[] {
  const mapa = new Map<string, OpcaoComunidade>();
  for (const c of lista) {
    const atual = mapa.get(c.local.chave);
    if (atual) atual.total++;
    else mapa.set(c.local.chave, { chave: c.local.chave, nome: c.local.nome, total: 1 });
  }
  return [...mapa.values()].sort((a, b) =>
    a.chave === "matriz" ? -1 : b.chave === "matriz" ? 1 : a.nome.localeCompare(b.nome, "pt-BR"),
  );
}
