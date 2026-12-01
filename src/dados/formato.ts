import type { EscaladoBruto, MissaBruta } from "../types/escala";
import { lerData, lerHora, lerListaBruta } from "./leitura";
import { resolverLocal } from "./resolver";

/** Chave curta e aleatória (posição de coroinha ou id de missa nova). */
export function novaChave(tamanho = 6): string {
  let s = "";
  while (s.length < tamanho) s += Math.random().toString(36).slice(2);
  return s.slice(0, tamanho);
}

export function novoIdMissa(): string {
  return `m-${Date.now().toString(36)}-${novaChave(4)}`;
}

/** Chave "natural" de uma missa: mesmo dia + mesma hora + mesmo local = mesma missa. */
export function chaveNatural(data: string, hora: string, local: string): string {
  return `${data}|${hora}|${resolverLocal(local).chave}`;
}

const A_DEFINIR = /^a\s+definir\b\s*(?:\((\d+)\))?/i;

export function ehVaga(e: EscaladoBruto): boolean {
  return e.vaga === true || !e.nome?.trim() || A_DEFINIR.test(e.nome.trim());
}

/** Normaliza a lista de coroinhas de uma missa: objetos, chaves únicas e "A definir (3)" -> 3 vagas. */
function lerEscalados(valor: unknown): EscaladoBruto[] {
  if (!Array.isArray(valor)) return [];
  const usadas = new Set<string>();
  const saida: EscaladoBruto[] = [];
  // Determinístico: a mesma lista sempre gera as mesmas chaves (no aparelho e dentro da transação).
  const chaveUnica = (k: unknown, padrao: string) => {
    const base = typeof k === "string" && k.trim() ? k.trim() : padrao;
    let chave = base;
    for (let n = 2; usadas.has(chave); n++) chave = `${base}~${n}`;
    usadas.add(chave);
    return chave;
  };

  valor.forEach((bruto, i) => {
    const e: EscaladoBruto =
      typeof bruto === "string" ? { nome: bruto } : bruto && typeof bruto === "object" ? { ...(bruto as EscaladoBruto) } : {};
    const nome = typeof e.nome === "string" ? e.nome.trim() : "";
    const funcao = typeof e.funcao === "string" ? e.funcao.trim() : "";
    const m = nome.match(A_DEFINIR);
    if (e.vaga === true || !nome || m) {
      const n = m?.[1] ? Math.min(Number(m[1]), 20) : 1;
      for (let j = 0; j < n; j++) {
        saida.push({ k: chaveUnica(j === 0 ? e.k : undefined, `v${i}-${j}`), vaga: true, nome: "", funcao: j === 0 ? funcao : "" });
      }
      return;
    }
    const item: EscaladoBruto = { k: chaveUnica(e.k, `i${i}`), nome, funcao };
    if (typeof e.id === "string" && e.id.trim()) item.id = e.id.trim();
    saida.push(item);
  });
  return saida;
}

/**
 * Converte o valor do campo do Firestore (texto JSON antigo ou lista nova) em missas
 * com id e chaves garantidos. Itens sem data/horário válidos são mantidos como estão
 * (o site os ignora ao exibir, mas uma edição não os apaga).
 */
export function paraMissasBrutas(valor: unknown): { missas: MissaBruta[]; erro?: string } {
  const { itens, erro } = lerListaBruta(valor);
  const ids = new Set<string>();
  const missas: MissaBruta[] = [];

  itens.forEach((bruto) => {
    if (!bruto || typeof bruto !== "object") return;
    const item = bruto as Record<string, unknown>;
    const texto = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
    const data = lerData(texto(item.data));
    const hora = lerHora(texto(item.horario));

    let id = texto(item.id).trim();
    if (!id) id = data && hora ? `${data}-${hora.replace(":", "")}-${resolverLocal(texto(item.local)).chave}` : `item-${missas.length}`;
    let unico = id;
    for (let n = 2; ids.has(unico); n++) unico = `${id}-${n}`;
    ids.add(unico);

    const missa: MissaBruta = {
      ...(item as object),
      id: unico,
      data: texto(item.data),
      horario: texto(item.horario),
      local: texto(item.local),
      padre: texto(item.padre),
      coroinhas_escalados: lerEscalados(item.coroinhas_escalados),
    };
    if (typeof item.observacao === "string") missa.observacao = item.observacao;
    if (typeof item.nota === "string") missa.nota = item.nota;
    missas.push(missa);
  });

  return { missas, erro };
}

/** Remove `undefined` (o Firestore não aceita) e faz uma cópia profunda segura. */
export function limparParaGravar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}
