import type { CelebracaoBruta } from "../types/escala";

/**
 * Fallback de confissões, usado SOMENTE quando o documento
 * escalas_mensais/mes_atual não tiver o campo "confissoes" (ou ele estiver vazio/inválido).
 * O caminho recomendado é colar a lista no Firestore, no campo "confissoes" (texto JSON),
 * no mesmo formato do campo "missas".
 * Datas já passadas nunca aparecem como "Próxima".
 */
export const CONFISSOES_PADRAO: CelebracaoBruta[] = [
  { id: "escalaoutubro-rafael-2026-10-21-0830-Secretaria-1", data: "2026-10-21", horario: "08:30", local: "Secretaria", padre: "Padre Rafael" },
  { id: "escalaoutubro-ivan-2026-10-22-08hs-confissoes-1", data: "2026-10-22", horario: "08hs", local: "Confissões", padre: "Padre Ivan" },
  { id: "escalaoutubro-rafael-2026-10-23-17hs-confissoes-1", data: "2026-10-23", horario: "17hs", local: "Confissões", padre: "Padre Rafael" },
  { id: "escalaoutubro-ivanerafael-2026-10-24-08hs-cp-1", data: "2026-10-24", horario: "08hs", local: "CP (Confissões)", padre: "Padre Ivan e Padre Rafael" },
  { id: "escalaoutubro-ivan-2026-10-27-17hs-confissoes-1", data: "2026-10-27", horario: "17hs", local: "Confissões", padre: "Padre Ivan" },
  { id: "escalaoutubro-rafael-2026-10-28-0830-Secretaria-1", data: "2026-10-28", horario: "08:30", local: "Secretaria", padre: "Padre Rafael" },
  { id: "escalaoutubro-ivan-2026-10-29-08hs-confissoes-1", data: "2026-10-29", horario: "08hs", local: "Confissões", padre: "Padre Ivan" },
  { id: "escalaoutubro-ivan-2026-10-31-08hs-matriz-1", data: "2026-10-31", horario: "08hs", local: "Matriz (Confissões)", padre: "Padre Ivan" },
  { id: "escalaoutubro-rafael-2026-10-31-09hs-pqsjoao-1", data: "2026-10-31", horario: "09hs", local: "Parque São João (Confissões)", padre: "Padre Rafael" },
];
