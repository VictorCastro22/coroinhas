import type { EscaladoBruto, MissaBruta } from "../types/escala";
import { chaveNatural, novaChave } from "../dados/formato";
import { lerData, lerHora, lerListaBruta, rotuloHora } from "../dados/leitura";
import { identificarNomes, melhorCandidato, padreCanonico, resolverLocal, type EscolhasManuais, type Identificacao } from "../dados/resolver";
import { normalizar } from "../utils/normalizar";
import { expandirTitulo } from "../dados/resolver";

import { lerListaNomes, NOME_ORIGEM, type MissaLida, type Origem, type ResultadoLeitura } from "./tipos";

/* ------------------------------------------------------------------ */
/* JSON (formato antigo do site)                                       */
/* ------------------------------------------------------------------ */

export function lerJsonEscala(texto: string): ResultadoLeitura {
  const avisos: string[] = [];
  const { itens, erro } = lerListaBruta(texto);
  if (erro) avisos.push(erro);
  const missas: MissaLida[] = [];
  itens.forEach((bruto, i) => {
    const item = (bruto ?? {}) as Record<string, unknown>;
    const data = lerData(String(item.data ?? ""));
    const hora = lerHora(String(item.horario ?? ""));
    if (!data || !hora) {
      avisos.push(`Item #${i + 1}: data "${item.data}" ou horário "${item.horario}" inválido — ignorado.`);
      return;
    }
    const nomes: string[] = [];
    const funcoes: Record<string, string> = {};
    let vagas = 0;
    for (const c of Array.isArray(item.coroinhas_escalados) ? item.coroinhas_escalados : []) {
      const nome = typeof c === "string" ? c : typeof c?.nome === "string" ? c.nome : "";
      const funcao = typeof c?.funcao === "string" ? c.funcao.trim() : "";
      const lido = lerListaNomes(nome);
      vagas += lido.vagas + (!nome.trim() ? 1 : 0);
      for (const n of lido.nomes) {
        nomes.push(n);
        if (funcao && !/^definida no dia$/i.test(funcao)) funcoes[n] = funcao;
      }
    }
    const obs = [item.observacao, item.obs].filter((o): o is string => typeof o === "string" && !!o.trim());
    missas.push({ data, hora, local: String(item.local ?? ""), padre: String(item.padre ?? ""), observacoes: obs, nomes, vagas, origem: "json", funcoes });
  });
  return { origem: "json", missas, avisos };
}

/* ------------------------------------------------------------------ */
/* Cruzamento das fontes                                               */
/* ------------------------------------------------------------------ */

export interface Divergencia {
  tipo: "pessoa-adicionada" | "pessoa-so-no-dia" | "pessoa-removida" | "missa-adicionada" | "celebrante" | "nome-corrigido";
  texto: string;
}

export interface EscalaCombinada {
  missas: MissaLida[];
  divergencias: Divergencia[];
  avisos: string[];
  fontes: Origem[];
}

const ehModeloDia = (o: Origem) => o === "pdf-dia" || o === "texto-dia" || o === "json";

function chaveDe(m: MissaLida): string {
  return chaveNatural(m.data, m.hora, m.local);
}

function rotulo(m: MissaLida): string {
  const [, mes, dia] = m.data.split("-");
  return `${dia}/${mes} ${rotuloHora(m.hora)} ${resolverLocal(m.local).nome}`;
}

/** Identidade de uma pessoa para comparar fontes: id do cadastro, ou o nome normalizado. */
function identidade(nome: string): string {
  const { melhor, empate } = melhorCandidato(nome);
  return melhor && !empate ? `id:${melhor.id}` : `nome:${normalizar(nome)}`;
}

/**
 * Junta as leituras. O modelo "por dia" é a base (traz as vagas "A definir"); o modelo
 * "por coroinha" completa e valida: quem aparece só na lista da pessoa é acrescentado
 * (o PDF por dia às vezes perde texto na quebra de página) e as diferenças são relatadas.
 */
export function combinarLeituras(leituras: ResultadoLeitura[]): EscalaCombinada {
  const divergencias: Divergencia[] = [];
  const avisos = leituras.flatMap((l) => l.avisos.map((a) => `${NOME_ORIGEM[l.origem]}: ${a}`));
  const bases = leituras.filter((l) => ehModeloDia(l.origem));
  const complementos = leituras.filter((l) => !ehModeloDia(l.origem));

  const missas: MissaLida[] = [];
  const porChave = new Map<string, MissaLida>();
  const adicionar = (m: MissaLida) => {
    const c = chaveDe(m);
    const existente = porChave.get(c);
    if (existente) {
      // Mesma missa em duas fontes-base: junta os nomes.
      for (const n of m.nomes) if (!existente.nomes.some((x) => identidade(x) === identidade(n))) existente.nomes.push(n);
      existente.vagas = Math.max(existente.vagas, m.vagas);
      existente.funcoes = { ...m.funcoes, ...existente.funcoes };
      return;
    }
    const copia = { ...m, nomes: [...m.nomes], observacoes: [...m.observacoes] };
    porChave.set(c, copia);
    missas.push(copia);
  };
  bases.forEach((l) => l.missas.forEach(adicionar));

  if (complementos.length) {
    const temBase = bases.length > 0;
    const vistas = new Map<string, Set<string>>(); // chave -> identidades confirmadas pelo PDF por coroinha
    for (const l of complementos) {
      for (const m of l.missas) {
        const c = chaveDe(m);
        const ids = vistas.get(c) ?? new Set<string>();
        vistas.set(c, ids);
        const alvo = porChave.get(c);
        if (!alvo) {
          if (temBase) divergencias.push({ tipo: "missa-adicionada", texto: `${rotulo(m)} só aparece no PDF por coroinha (${m.nomes.join(", ")}) — incluída.` });
          adicionar(m);
          m.nomes.forEach((n) => ids.add(identidade(n)));
          continue;
        }
        if (temBase && m.padre && alvo.padre && padreCanonico(m.padre) !== padreCanonico(alvo.padre)) {
          divergencias.push({ tipo: "celebrante", texto: `${rotulo(m)}: celebrante “${alvo.padre}” no PDF por dia e “${m.padre}” no PDF por coroinha.` });
        }
        for (const nome of m.nomes) {
          const id = identidade(nome);
          ids.add(id);
          const i = alvo.nomes.findIndex((x) => identidade(x) === id);
          if (i >= 0) {
            // Mesmo coroinha: o nome do cabeçalho do PDF por coroinha é o mais confiável.
            if (normalizar(alvo.nomes[i]) !== normalizar(nome)) {
              divergencias.push({ tipo: "nome-corrigido", texto: `${rotulo(m)}: “${alvo.nomes[i]}” corrigido para “${nome}”.` });
              alvo.nomes[i] = nome;
            }
          } else {
            alvo.nomes.push(nome);
            if (temBase) divergencias.push({ tipo: "pessoa-adicionada", texto: `${rotulo(m)}: ${nome} estava só no PDF por coroinha — incluído(a).` });
          }
        }
      }
    }
    if (temBase) {
      // Pessoas cuja lista no PDF por coroinha está completa (bate com o "N escalas" do cabeçalho).
      const completos = new Set<string>();
      for (const l of complementos) {
        const lidas = new Map<string, number>();
        l.missas.forEach((m) => m.nomes.forEach((n) => lidas.set(n, (lidas.get(n) ?? 0) + 1)));
        for (const [nome, total] of Object.entries(l.totaisAnunciados ?? {})) {
          if (lidas.get(nome) === total) completos.add(identidade(nome));
        }
      }
      for (const m of missas) {
        const ids = vistas.get(chaveDe(m));
        m.nomes = m.nomes.filter((nome) => {
          const id = identidade(nome);
          if (ids?.has(id)) return true;
          if (completos.has(id)) {
            divergencias.push({
              tipo: "pessoa-removida",
              texto: `${rotulo(m)}: ${nome} foi retirado(a) — não está na lista completa dele(a) no PDF por coroinha (provável texto fora de lugar).`,
            });
            return false;
          }
          divergencias.push({ tipo: "pessoa-so-no-dia", texto: `${rotulo(m)}: ${nome} está no PDF por dia, mas não na lista dele(a) no PDF por coroinha.` });
          return true;
        });
      }
    }
  }

  missas.sort((a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora) || resolverLocal(a.local).nome.localeCompare(resolverLocal(b.local).nome, "pt-BR"));
  return { missas, divergencias, avisos, fontes: leituras.map((l) => l.origem) };
}

/* ------------------------------------------------------------------ */
/* Conversão para o formato gravado                                    */
/* ------------------------------------------------------------------ */

/** Observações internas (não aparecem para o público). */
const NOTA_INTERNA = /exce[cç][aã]o|autorizad|limite de missas/i;

export function separarObservacoes(obs: string[]): { observacao: string; nota: string } {
  const publicas: string[] = [];
  const internas: string[] = [];
  for (const o of obs) {
    const t = o.trim().replace(/\s+/g, " ");
    if (!t) continue;
    (NOTA_INTERNA.test(t) ? internas : publicas).push(t);
  }
  if (publicas.some((p) => /local n[aã]o informado/i.test(p))) {
    const i = publicas.indexOf("Local a confirmar");
    if (i >= 0) publicas.splice(i, 1);
  }
  const unicas = (l: string[]) => [...new Set(l)].join("; ");
  return { observacao: unicas(publicas), nota: unicas(internas) };
}

export function todosOsNomes(missas: MissaLida[]): string[] {
  return [...new Set(missas.flatMap((m) => m.nomes))];
}

export function identificarEscala(missas: MissaLida[], escolhas: EscolhasManuais): Map<string, Identificacao> {
  return identificarNomes(todosOsNomes(missas), escolhas);
}

/** Gera as missas no formato do Firestore (nomes reduzidos do cadastro, vagas abertas, sem funções). */
export function paraMissasBrutasImportadas(missas: MissaLida[], ident: Map<string, Identificacao>): MissaBruta[] {
  const ids = new Set<string>();
  return missas.map((m) => {
    const local = resolverLocal(m.local);
    let id = `${m.data}-${m.hora.replace(":", "")}-${local.chave}`;
    for (let n = 2; ids.has(id); n++) id = `${m.data}-${m.hora.replace(":", "")}-${local.chave}-${n}`;
    ids.add(id);

    const { observacao, nota } = separarObservacoes(m.observacoes);
    const escalados: EscaladoBruto[] = m.nomes
      .filter((nome) => ident.get(nome.trim().replace(/\s+/g, " "))?.status !== "ignorado")
      .map((nome) => {
        const i = ident.get(nome.trim().replace(/\s+/g, " "));
        const e: EscaladoBruto = { k: novaChave(), nome: i?.nomeExibicao ?? nome, funcao: m.funcoes?.[nome] ?? "" };
        if (i?.id) e.id = i.id;
        return e;
      })
      .sort((a, b) => (a.nome ?? "").localeCompare(b.nome ?? "", "pt-BR"));
    for (let v = 0; v < m.vagas; v++) escalados.push({ k: novaChave(), vaga: true, nome: "", funcao: "" });

    return {
      id,
      data: m.data,
      horario: rotuloHora(m.hora),
      local: local.conhecido ? local.nome : m.local.trim(),
      padre: padreCanonico(m.padre) || expandirTitulo(m.padre),
      observacao,
      nota,
      coroinhas_escalados: escalados,
    };
  });
}
