import { parse, isValid } from "date-fns";
import type { Celebracao, CelebracaoBruta, CoroinhaEscalado, TipoCelebracao } from "../types/escala";
import { normalizar } from "../utils/normalizar";
import { resolverCoroinha, resolverLocal, resolverPadres } from "./resolver";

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

function lerCoroinhas(valor: unknown): CoroinhaEscalado[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map((c): CoroinhaEscalado | null => {
      const nomeOriginal = typeof c === "string" ? c : typeof c?.nome === "string" ? c.nome : "";
      if (!nomeOriginal.trim()) return null;
      const funcao = typeof c?.funcao === "string" && c.funcao.trim() ? c.funcao.trim() : "Definida no dia";
      const r = resolverCoroinha(nomeOriginal);
      return { chave: r.chave, nomeOriginal: nomeOriginal.trim(), nome: r.nome, foto: r.foto, funcao };
    })
    .filter((c): c is CoroinhaEscalado => c !== null);
}

/** Converte itens brutos em celebrações normalizadas e ordenadas. Itens inválidos são ignorados (com aviso). */
export function normalizarCelebracoes(itens: unknown[], tipo: TipoCelebracao, avisos: string[]): Celebracao[] {
  const ids = new Set<string>();
  const lista: Celebracao[] = [];

  itens.forEach((bruto, i) => {
    const item = bruto as Partial<CelebracaoBruta> | null;
    if (!item || typeof item !== "object") return;
    const data = lerData(String(item.data ?? ""));
    const hora = lerHora(String(item.horario ?? ""));
    if (!data || !hora) {
      avisos.push(`${tipo} #${i + 1} ignorada: data "${item.data}" ou horário "${item.horario}" inválido.`);
      return;
    }
    const localOriginal = String(item.local ?? "").trim();
    const padreOriginal = String(item.padre ?? "").trim();
    const local = resolverLocal(localOriginal);

    let id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : `${data}-${hora.replace(":", "")}-${local.chave}`;
    if (ids.has(id)) id = `${id}-${i}`;
    ids.add(id);

    lista.push({
      id,
      tipo,
      data,
      hora,
      horaLabel: rotuloHora(hora),
      inicio: parse(`${data} ${hora}`, "yyyy-MM-dd HH:mm", new Date()),
      local,
      localOriginal,
      padres: resolverPadres(padreOriginal),
      padreOriginal,
      coroinhas: lerCoroinhas(item.coroinhas_escalados),
    });
  });

  return lista.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}
