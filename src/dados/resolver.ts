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
  [/^(mons|monsenhor)\b/, "monsenhor"],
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

/** "Pe. Fulano" -> "Padre Fulano", "Fr." -> "Frei", "Diác." -> "Diácono" (para nomes fora do cadastro). */
export function expandirTitulo(texto: string): string {
  return texto
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(?:pe|pde|pr)\.?\s+/i, "Padre ")
    .replace(/^fr\.?\s+/i, "Frei ")
    .replace(/^di[aá]c\.?\s+/i, "Diácono ")
    .replace(/^c[oô]n\.?\s+/i, "Cônego ")
    .replace(/^mons\.?\s+/i, "Monsenhor ")
    .replace(/^d\.\s+/i, "Dom ");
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
  const nome = expandirTitulo(texto) || "A definir";
  return { chave: `x-${n || "a-definir"}`, nome, foto: FOTO_PADRAO };
}

const cachePadres = new Map<string, Padre[]>();

/** "Padre Ivan e Padre Rafael" / "Pe. Rafael e Diác. Adriano" -> [..] */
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

/** Texto padronizado para gravar: "Pe. Rafael e Diác. Adriano" -> "Padre Rafael e Diácono Adriano". */
export function padreCanonico(texto: string): string {
  if (!texto.trim()) return "";
  return resolverPadres(texto)
    .map((p) => p.nome)
    .join(" e ");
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
  cadastrado: boolean;
}

export interface CoroinhaCadastro {
  id: string;
  nome: string;
  foto: string;
}

const cadastroCoroinhas = coroinhas.map((c) => ({ ...c, palavras: palavras(c.nome) }));
const porId = new Map(cadastroCoroinhas.map((c) => [c.id, c]));
const apelidosCoroinhas = new Map(Object.entries(APELIDOS_COROINHAS).map(([nome, id]) => [normalizar(nome), id]));

/** Cadastro completo (src/dados/coroinhas.ts), em ordem alfabética. */
export const CADASTRO: CoroinhaCadastro[] = [...coroinhas].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

export function coroinhaPorId(id: string | undefined): CoroinhaCadastro | undefined {
  return id ? porId.get(id) : undefined;
}

export interface Candidato {
  id: string;
  nome: string;
  foto: string;
  /** 2 por palavra idêntica, 1 por palavra parecida (erro de OCR). */
  pontos: number;
  /** O 1º nome do cadastro é o 1º nome do PDF. */
  primeira: boolean;
  /** Soma das posições das palavras no nome do PDF (menor = mais "na frente" = melhor). */
  posicoes: number;
}

function comparar(a: Candidato, b: Candidato): number {
  return b.pontos - a.pontos || Number(b.primeira) - Number(a.primeira) || a.posicoes - b.posicoes;
}

/**
 * Candidatos do cadastro para um nome completo do PDF, do melhor para o pior.
 * Todas as palavras do nome cadastrado ("Eduarda Cordeiro") precisam aparecer no nome
 * do PDF ("Maria Eduarda Cardeiro Nogueira"), aceitando erro de 1–2 letras em palavras longas.
 * Palavras exatas valem mais, então "Kauan" nunca vira "Kauane". Em empate, vence quem
 * aparece mais à frente: "Gabriel Cristian Gomes da Silva" -> "Gabriel Cristian" (e não "Gabriel Gomes").
 */
export function candidatosCoroinha(nomeCompleto: string): Candidato[] {
  const doPdf = palavras(nomeCompleto);
  const lista: Candidato[] = [];
  const idApelido = apelidosCoroinhas.get(normalizar(nomeCompleto));
  for (const c of cadastroCoroinhas) {
    if (!c.palavras.length) continue;
    if (c.id === idApelido) {
      lista.push({ id: c.id, nome: c.nome, foto: c.foto, pontos: 999, primeira: true, posicoes: 0 });
      continue;
    }
    let pontos = 0;
    let posicoes = 0;
    let ok = true;
    for (const p of c.palavras) {
      let pos = doPdf.indexOf(p);
      if (pos >= 0) pontos += 2;
      else {
        pos = doPdf.findIndex((q) => parecidas(p, q));
        if (pos >= 0) pontos += 1;
        else {
          ok = false;
          break;
        }
      }
      posicoes += pos;
    }
    if (!ok) continue;
    lista.push({ id: c.id, nome: c.nome, foto: c.foto, pontos, primeira: c.palavras[0] === doPdf[0], posicoes });
  }
  return lista.sort(comparar);
}

/** Melhor candidato e se houve empate entre os dois primeiros. */
export function melhorCandidato(nomeCompleto: string): { melhor?: Candidato; empate: boolean; candidatos: Candidato[] } {
  const candidatos = candidatosCoroinha(nomeCompleto);
  const [a, b] = candidatos;
  return { melhor: a, empate: !!a && !!b && comparar(a, b) === 0, candidatos };
}

const cacheCoroinhas = new Map<string, CoroinhaResolvido>();

/** Encontra o coroinha do cadastro a partir do nome gravado (usado em dados antigos, sem id). */
export function resolverCoroinha(nomeOriginal: string): CoroinhaResolvido {
  const emCache = cacheCoroinhas.get(nomeOriginal);
  if (emCache) return emCache;

  const { melhor, empate } = melhorCandidato(nomeOriginal);
  const resultado: CoroinhaResolvido =
    melhor && !empate
      ? { chave: melhor.id, nome: melhor.nome, foto: melhor.foto, cadastrado: true }
      : {
          chave: `x-${normalizar(nomeOriginal).replace(/ /g, "-")}`,
          nome: nomeOriginal.trim().replace(/\s+/g, " "),
          foto: FOTO_PADRAO,
          cadastrado: false,
        };
  cacheCoroinhas.set(nomeOriginal, resultado);
  return resultado;
}

/* ------------------------------------------------------------------ */
/* Identificação em lote (importação), com detecção de homônimos       */
/* ------------------------------------------------------------------ */

export type StatusIdentificacao = "reconhecido" | "manual" | "ambiguo" | "homonimo" | "nao_cadastrado" | "ignorado";

export interface Identificacao {
  nomeCompleto: string;
  status: StatusIdentificacao;
  /** id em src/dados/coroinhas.ts (vazio quando o nome completo será mantido). */
  id?: string;
  /** Nome que vai aparecer no site. */
  nomeExibicao: string;
  foto: string;
  candidatos: Candidato[];
}

/** Valor especial: o "nome" é lixo de leitura e deve ser descartado. */
export const IGNORAR = "__ignorar__";

/** Escolha manual feita na prévia da importação: id do cadastro, null = manter nome completo, IGNORAR = descartar. */
export type EscolhasManuais = Record<string, string | null>;

/**
 * Identifica um lote de nomes completos. Se dois nomes completos DIFERENTES caírem no mesmo
 * registro do cadastro (ex.: duas "Isabelle"), nenhum dos dois é vinculado e ambos ficam
 * com o nome completo — evita confundir pessoas.
 */
export function identificarNomes(nomes: string[], escolhas: EscolhasManuais = {}): Map<string, Identificacao> {
  const resultado = new Map<string, Identificacao>();
  const unicos = [...new Set(nomes.map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean))];

  for (const nomeCompleto of unicos) {
    const { melhor, empate, candidatos } = melhorCandidato(nomeCompleto);
    const base = { nomeCompleto, candidatos };
    const manual = escolhas[nomeCompleto];
    if (manual === IGNORAR) {
      resultado.set(nomeCompleto, { ...base, status: "ignorado", nomeExibicao: nomeCompleto, foto: FOTO_PADRAO });
    } else if (manual !== undefined) {
      const c = coroinhaPorId(manual ?? undefined);
      resultado.set(
        nomeCompleto,
        c
          ? { ...base, status: "manual", id: c.id, nomeExibicao: c.nome, foto: c.foto }
          : { ...base, status: "manual", nomeExibicao: nomeCompleto, foto: FOTO_PADRAO },
      );
    } else if (melhor && !empate) {
      resultado.set(nomeCompleto, { ...base, status: "reconhecido", id: melhor.id, nomeExibicao: melhor.nome, foto: melhor.foto });
    } else {
      resultado.set(nomeCompleto, {
        ...base,
        status: melhor ? "ambiguo" : "nao_cadastrado",
        nomeExibicao: nomeCompleto,
        foto: FOTO_PADRAO,
      });
    }
  }

  // Homônimos: o mesmo id para pessoas diferentes (nomes completos que não são só erro de OCR).
  const porIdAuto = new Map<string, Identificacao[]>();
  for (const i of resultado.values()) {
    if (i.status !== "reconhecido" || !i.id) continue;
    porIdAuto.set(i.id, [...(porIdAuto.get(i.id) ?? []), i]);
  }
  for (const grupo of porIdAuto.values()) {
    if (grupo.length < 2) continue;
    const pessoasDiferentes = grupo.some((a) =>
      grupo.some((b) => a !== b && distancia(normalizar(a.nomeCompleto), normalizar(b.nomeCompleto)) > 3),
    );
    if (!pessoasDiferentes) continue;
    for (const i of grupo) {
      resultado.set(i.nomeCompleto, { ...i, status: "homonimo", id: undefined, nomeExibicao: i.nomeCompleto, foto: FOTO_PADRAO });
    }
  }
  return resultado;
}
