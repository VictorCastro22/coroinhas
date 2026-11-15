import type { Local, Padre } from "../types/escala";
import { APELIDOS_COROINHAS, FOTO_PADRAO, LOCAIS, PADRES } from "./cadastros";
import coroinhas from "./coroinhas";
import { distancia, normalizar, palavras, parecidas } from "../utils/normalizar";

/* ------------------------------------------------------------------ */
/* Padres                                                              */
/* ------------------------------------------------------------------ */

const TITULOS: [RegExp, string][] = [
  [/^(pe|pde|padre|pr)\b/, "padre"],
  [/^(diac|diacono)\b/, "diacono"],
  [/^(con|conego|cn)\b/, "conego"],
  [/^(fr|frei)\b/, "frei"],
  [/^(d|dom)\b/, "dom"],
];

function normalizarPadre(texto: string): string {
  let n = normalizar(texto);
  for (const [regex, titulo] of TITULOS) {
    if (regex.test(n)) {
      n = n.replace(regex, titulo);
      break;
    }
  }
  return n.replace(/\s+/g, " ").trim();
}

const indicePadres = new Map<string, (typeof PADRES)[number]>();
for (const p of PADRES) {
  for (const nome of [p.nome, ...(p.apelidos ?? [])]) indicePadres.set(normalizarPadre(nome), p);
}

function resolverUmPadre(texto: string): Padre {
  const n = normalizarPadre(texto);
  const candidatos = [n, `padre ${n}`];
  for (const c of candidatos) {
    const p = indicePadres.get(c);
    if (p) return { chave: p.chave, nome: p.nome, foto: p.foto };
  }
  // Erro de digitação/OCR: aceita até 2 letras de diferença em nomes longos.
  let melhor: { p: (typeof PADRES)[number]; d: number } | null = null;
  for (const [apelido, p] of indicePadres) {
    for (const c of candidatos) {
      if (Math.min(apelido.length, c.length) < 9) continue;
      const d = distancia(apelido, c);
      if (d <= 2 && (!melhor || d < melhor.d)) melhor = { p, d };
    }
  }
  if (melhor) return { chave: melhor.p.chave, nome: melhor.p.nome, foto: melhor.p.foto };
  const nome = texto.trim().replace(/\s+/g, " ") || "A definir";
  return { chave: `x-${n || "a-definir"}`, nome, foto: FOTO_PADRAO };
}

const cachePadres = new Map<string, Padre[]>();

/** "Padre Ivan e Padre Rafael" -> [Ivan, Rafael] */
export function resolverPadres(texto: string): Padre[] {
  const emCache = cachePadres.get(texto);
  if (emCache) return emCache;
  const partes = (texto || "")
    .split(/\s*(?:,|&|\/|\+|\be\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const resultado = (partes.length ? partes : ["A definir"]).map(resolverUmPadre);
  cachePadres.set(texto, resultado);
  return resultado;
}

/* ------------------------------------------------------------------ */
/* Locais                                                              */
/* ------------------------------------------------------------------ */

const indiceLocais: { apelido: string; local: (typeof LOCAIS)[number] }[] = LOCAIS.flatMap((l) =>
  [l.nome, l.chave.replace(/-/g, " "), ...(l.apelidos ?? [])].map((a) => ({ apelido: normalizar(a), local: l })),
).sort((a, b) => b.apelido.length - a.apelido.length);

function linkBusca(nome: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Igreja ${nome}, Maranguape - CE`)}`;
}

function paraLocal(l: (typeof LOCAIS)[number]): Local {
  return { chave: l.chave, nome: l.nome, mapa: l.mapa ?? linkBusca(l.nome), conhecido: true };
}

const cacheLocais = new Map<string, Local>();

export function resolverLocal(texto: string): Local {
  const emCache = cacheLocais.get(texto);
  if (emCache) return emCache;

  const n = normalizar(texto);
  const comEspacos = ` ${n} `;
  let resultado: Local | null = null;

  // 1) igual a um nome/apelido; 2) contém um nome/apelido ("Matriz (Confissões)", "Santo Antônio Parque Santa Fé")
  const exato = indiceLocais.find((i) => i.apelido === n);
  const contido = exato ?? indiceLocais.find((i) => comEspacos.includes(` ${i.apelido} `));
  if (contido) resultado = paraLocal(contido.local);

  // 3) erro de digitação no nome inteiro
  if (!resultado && n.length >= 6) {
    const limite = n.length >= 10 ? 2 : 1;
    const parecido = indiceLocais.find((i) => i.apelido.length >= 6 && distancia(i.apelido, n) <= limite);
    if (parecido) resultado = paraLocal(parecido.local);
  }

  if (!resultado) {
    const nome = texto.trim().replace(/\s+/g, " ") || "Local a definir";
    resultado = { chave: `x-${n.replace(/ /g, "-") || "indefinido"}`, nome, mapa: linkBusca(nome), conhecido: false };
  }
  cacheLocais.set(texto, resultado);
  return resultado;
}

/* ------------------------------------------------------------------ */
/* Coroinhas                                                           */
/* ------------------------------------------------------------------ */

export interface CoroinhaResolvido {
  chave: string;
  nome: string;
  foto: string;
}

const cadastroCoroinhas = coroinhas.map((c) => ({ ...c, palavras: palavras(c.nome) }));
const apelidosCoroinhas = new Map(Object.entries(APELIDOS_COROINHAS).map(([nome, id]) => [normalizar(nome), id]));
const cacheCoroinhas = new Map<string, CoroinhaResolvido>();

/**
 * Encontra o coroinha do cadastro a partir do nome do PDF.
 * Todas as palavras do nome cadastrado ("Eduarda Cordeiro") precisam aparecer no
 * nome do PDF ("Maria Eduarda Cardeiro Nogueira"), aceitando erro de 1–2 letras
 * em palavras longas. Palavras exatas valem mais, então "Kauan" nunca vira "Kauane".
 */
export function resolverCoroinha(nomeOriginal: string): CoroinhaResolvido {
  const emCache = cacheCoroinhas.get(nomeOriginal);
  if (emCache) return emCache;

  const n = normalizar(nomeOriginal);
  let resultado: CoroinhaResolvido | null = null;

  const idApelido = apelidosCoroinhas.get(n);
  const porApelido = idApelido ? cadastroCoroinhas.find((c) => c.id === idApelido) : undefined;
  if (porApelido) resultado = { chave: porApelido.id, nome: porApelido.nome, foto: porApelido.foto };

  if (!resultado) {
    const doPdf = palavras(nomeOriginal);
    let melhor: { c: (typeof cadastroCoroinhas)[number]; pontos: number; primeira: boolean } | null = null;

    for (const c of cadastroCoroinhas) {
      if (!c.palavras.length) continue;
      let pontos = 0;
      let ok = true;
      for (const p of c.palavras) {
        if (doPdf.includes(p)) pontos += 2;
        else if (doPdf.some((q) => parecidas(p, q))) pontos += 1;
        else {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const primeira = c.palavras[0] === doPdf[0];
      const melhorQue =
        !melhor ||
        pontos > melhor.pontos ||
        (pontos === melhor.pontos && primeira && !melhor.primeira);
      if (melhorQue) melhor = { c, pontos, primeira };
    }
    if (melhor) resultado = { chave: melhor.c.id, nome: melhor.c.nome, foto: melhor.c.foto };
  }

  if (!resultado) {
    const nome = nomeOriginal.trim().replace(/\s+/g, " ");
    resultado = { chave: `x-${n.replace(/ /g, "-")}`, nome, foto: FOTO_PADRAO };
  }
  cacheCoroinhas.set(nomeOriginal, resultado);
  return resultado;
}
