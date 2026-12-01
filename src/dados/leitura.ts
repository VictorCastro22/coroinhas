import { parse, isValid } from "date-fns";
import { normalizar } from "../utils/normalizar";

/**
 * Converte o valor do campo do Firestore (string JSON colada ou array) em itens brutos.
 * Tolera o que costuma vir ao colar: "const escalas = [...]", comentários "// ---",
 * vírgula sobrando antes de "]" ou "}".
 */
export function lerListaBruta(valor: unknown): { itens: unknown[]; erro?: string } {
  if (valor == null || valor === "") return { itens: [] };
  if (Array.isArray(valor)) return { itens: valor };
  if (typeof valor !== "string") return { itens: [], erro: "Formato inesperado (esperado texto JSON ou lista)." };

  let texto = valor.replace(/^\uFEFF/, "").trim();
  const inicio = texto.indexOf("[");
  const fim = texto.lastIndexOf("]");
  if (inicio === -1 || fim <= inicio) return { itens: [], erro: "Não encontrei a lista [ ... ] no texto." };
  texto = texto
    .slice(inicio, fim + 1)
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/,\s*\/\/[^\n]*/g, ",")
    .replace(/,(\s*[\]}])/g, "$1");

  try {
    const lido: unknown = JSON.parse(texto);
    return Array.isArray(lido) ? { itens: lido } : { itens: [], erro: "O JSON não é uma lista." };
  } catch (e) {
    return { itens: [], erro: `JSON inválido: ${(e as Error).message}` };
  }
}

/** "19hs" -> 19:00, "06:15" -> 06:15, "8h30" -> 08:30 */
export function lerHora(texto: string): string | null {
  const m = normalizar(texto).match(/(\d{1,2})\s*(?:hrs|hs|h)?\s*(\d{2})?/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** "19:00" -> "19h", "17:30" -> "17h30" */
export function rotuloHora(hora: string): string {
  const [h, m] = hora.split(":");
  return `${Number(h)}h${m === "00" ? "" : m}`;
}

/** Aceita "2026-11-22" e "22/11/2026". */
export function lerData(texto: string): string | null {
  const t = (texto ?? "").trim();
  let d: Date | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) d = parse(t, "yyyy-MM-dd", new Date());
  else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t)) d = parse(t, "d/M/yyyy", new Date());
  if (!d || !isValid(d)) return null;
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}
