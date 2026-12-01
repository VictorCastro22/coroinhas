import { normalizar } from "../utils/normalizar";

export type Origem = "pdf-dia" | "pdf-coroinha" | "texto-dia" | "texto-coroinha" | "json";

export const NOME_ORIGEM: Record<Origem, string> = {
  "pdf-dia": "PDF por dia",
  "pdf-coroinha": "PDF por coroinha",
  "texto-dia": "Texto (por dia)",
  "texto-coroinha": "Texto (por coroinha)",
  json: "JSON",
};

/** Uma missa como foi lida de uma fonte (antes de cruzar com o cadastro). */
export interface MissaLida {
  data: string; // yyyy-MM-dd
  hora: string; // HH:mm
  local: string; // texto original ("Santa Luzia/UPA")
  padre: string; // texto original ("Pe. Rafael e Diác. Adriano")
  observacoes: string[];
  /** Nomes completos, como vieram. */
  nomes: string[];
  vagas: number;
  origem: Origem;
  /** Funções já definidas (só no JSON): nome completo -> função. */
  funcoes?: Record<string, string>;
}

/** Escala de uma pessoa (modelo "organização por coroinha"). */
export interface LinhaCoroinha {
  nome: string;
  data: string;
  hora: string | null;
  local: string;
  padre: string;
  observacoes: string[];
}

export interface ResultadoLeitura {
  origem: Origem;
  /** Mês/ano de referência detectados ("Dezembro de 2026"). */
  mes?: number; // 1..12
  ano?: number;
  missas: MissaLida[];
  /** Só no modelo por coroinha: pessoa -> quantidade de escalas anunciada no cabeçalho. */
  totaisAnunciados?: Record<string, number>;
  avisos: string[];
}

export const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "Dezembro de 2026" em qualquer lugar do texto. */
export function detectarMesAno(texto: string): { mes?: number; ano?: number } {
  const m = normalizar(texto).match(new RegExp(`\\b(${MESES.join("|")}) de (\\d{4})\\b`));
  if (!m) return {};
  return { mes: MESES.indexOf(m[1]) + 1, ano: Number(m[2]) };
}

/**
 * Monta yyyy-MM-dd para um dia/mês sem ano, a partir do mês de referência.
 * Escala de dezembro/2026 com "01/01" -> 2027-01-01 (virada de ano).
 */
export function montarData(dia: number, mes: number, ref: { mes?: number; ano?: number }): string | null {
  if (!(dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12)) return null;
  const anoRef = ref.ano ?? new Date().getFullYear();
  const mesRef = ref.mes ?? mes;
  let ano = anoRef;
  if (mes - mesRef < -6) ano++; // dez -> jan
  else if (mes - mesRef > 6) ano--; // jan -> dez anterior
  const d = new Date(ano, mes - 1, dia);
  if (d.getMonth() !== mes - 1) return null;
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** "19h" -> 19:00, "17h30" -> 17:30 (só aceita o formato de horário das escalas). */
export function lerHoraEscala(texto: string): string | null {
  const m = texto.trim().match(/^(\d{1,2})\s*(?:h|hs|:)\s*(\d{2})?$/i);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Separa "Ana, Bia, A definir (2)" em nomes e quantidade de vagas (tolera "A definir (2) Bia" grudado). */
export function lerListaNomes(texto: string): { nomes: string[]; vagas: number } {
  const nomes: string[] = [];
  let vagas = 0;
  for (const parte of texto.split(",")) {
    let p = parte.trim().replace(/\s+/g, " ");
    p = p.replace(/\ba\s+definir\b\s*(?:\((\d+)\))?/gi, (_, n?: string) => {
      vagas += n ? Number(n) : 1;
      return " ";
    });
    p = p.replace(/\s+/g, " ").replace(/^[\s.;]+|[\s.;]+$/g, "");
    if (p && !nomes.some((n) => normalizar(n) === normalizar(p))) nomes.push(p);
  }
  return { nomes, vagas };
}

/** Separa "Matriz (a confirmar)" em local + observação. */
export function separarLocal(texto: string): { local: string; observacoes: string[] } {
  const t = texto.trim().replace(/\s+/g, " ");
  const m = t.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  if (m && m[1]) {
    const obs = /confirmar/i.test(m[2]) ? "Local a confirmar" : m[2];
    return { local: m[1], observacoes: [obs] };
  }
  return { local: t, observacoes: [] };
}

/** Texto que é cabeçalho/rodapé repetido em todas as páginas. */
export function ehBoilerplate(texto: string): boolean {
  const n = normalizar(texto);
  return (
    /^paroquia nossa senhora/.test(n) ||
    /^pastoral dos coroinhas/.test(n) ||
    /^pagina \d+$/.test(n) ||
    /^escala dos coroinhas$/.test(n) ||
    /organizacao por (dia|coroinha)/.test(n)
  );
}
