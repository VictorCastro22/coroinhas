/**
 * Normaliza textos vindos do PDF/OCR para comparação:
 * remove acentos, pontuação, hífens extras e espaços duplicados; deixa tudo minúsculo.
 *   "Urucarà"            -> "urucara"
 *   "Pe. Rafael"         -> "pe rafael"
 *   "Matriz (Confissões)"-> "matriz confissoes"
 */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-–—_.,;:/\\()[\]{}'"`´^~!?*+|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PALAVRAS_VAZIAS = new Set(["de", "da", "do", "das", "dos", "e"]);

/** Palavras significativas de um nome (sem "de", "da", "dos"…). */
export function palavras(texto: string): string[] {
  return normalizar(texto)
    .split(" ")
    .filter((p) => p && !PALAVRAS_VAZIAS.has(p));
}

/** Distância de edição (Levenshtein) entre duas strings. */
export function distancia(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min(atual[j - 1] + 1, anterior[j] + 1, anterior[j - 1] + custo);
    }
    anterior = atual;
  }
  return anterior[b.length];
}

/**
 * Duas palavras "parecidas" o bastante para serem erro de digitação/OCR.
 * Palavras curtas (< 6 letras) precisam ser idênticas — evita "Kauan" = "Kauane".
 */
export function parecidas(a: string, b: string): boolean {
  if (a === b) return true;
  const menor = Math.min(a.length, b.length);
  if (menor < 6) return false;
  return distancia(a, b) <= (menor >= 8 ? 2 : 1) + (Math.abs(a.length - b.length) === 1 ? 1 : 0);
}
