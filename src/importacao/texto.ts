import { PADRES } from "../dados/cadastros";
import { normalizar } from "../utils/normalizar";
import { linhasParaMissas } from "./layout";
import {
  detectarMesAno,
  ehBoilerplate,
  lerHoraEscala,
  lerListaNomes,
  MESES,
  montarData,
  separarLocal,
  type LinhaCoroinha,
  type MissaLida,
  type ResultadoLeitura,
} from "./tipos";

/**
 * Leitura de TEXTO colado (copiado do PDF, do WhatsApp…). É o plano B: o texto copiado
 * perde as colunas, então a separação local / celebrante / coroinhas é feita por padrões
 * ("Pe.", "Fr.", "Diác." …). Sempre confira a prévia. Para PDFs, prefira enviar o arquivo.
 */

const TITULO = String.raw`(?:Pe\.?|Pde\.?|Padre|Fr\.?|Frei|Di[áa]c\.?|Di[áa]cono|Dom|D\.|C[ôo]n\.?|C[ôo]nego|Mons\.?|Monsenhor)`;
const COMECA_TITULO = new RegExp(`^${TITULO}\\s+\\S`, "i");
const TEM_TITULO = new RegExp(`(^|\\s)${TITULO}\\s+\\S`, "i");

/** Nomes (sem título) dos celebrantes cadastrados, do mais longo para o mais curto: "Paulo de Abreu", "João Pedro", "Rafael"… */
const NOMES_PADRES = [
  ...new Set(
    PADRES.flatMap((p) => [p.nome, ...(p.apelidos ?? [])]).map((n) =>
      n.replace(/^(padre|frei|di[áa]cono|dom|c[ôo]nego|monsenhor)\s+/i, "").trim(),
    ),
  ),
].sort((a, b) => b.length - a.length);

/** Lê "Pe. Rafael e Diác. Adriano Ana Clara..., Bia" -> { padre: "Pe. Rafael e Diác. Adriano", resto: "Ana Clara..., Bia" } */
function separarPresidente(texto: string): { padre: string; resto: string } {
  let resto = texto.trim();
  const partes: string[] = [];
  for (;;) {
    const m = resto.match(new RegExp(`^(${TITULO})\\s+`, "i"));
    if (!m) break;
    const depois = resto.slice(m[0].length);
    const conhecido = NOMES_PADRES.find((n) => normalizar(depois).startsWith(`${normalizar(n)} `) || normalizar(depois) === normalizar(n));
    const nome = conhecido ? depois.slice(0, conhecido.length) : (depois.match(/^\S+/)?.[0] ?? "");
    partes.push(`${m[1]} ${nome}`.trim());
    resto = depois.slice(nome.length).trim();
    const e = resto.match(new RegExp(`^e\\s+(?=${TITULO}\\s)`, "i"));
    if (!e) break;
    resto = resto.slice(e[0].length);
  }
  return { padre: partes.join(" e "), resto };
}

/** Linha que começa com título mas é observação ("Diác. Adriano; louvores…"). */
function ehObservacaoComTitulo(linha: string): boolean {
  return new RegExp(`^${TITULO}\\s+[^\\s;:]+[;:]`, "i").test(linha);
}

function linhasUteis(texto: string): string[] {
  return texto
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !ehBoilerplate(l))
    .filter((l) => !/^(horario local presidente coroinhas|data horario local presidente)$/.test(normalizar(l)));
}

/* ------------------------------ por dia ------------------------------ */

const DIA = new RegExp(`^(\\d{1,2})\\s+(${MESES.join("|")})\\b`);
const LINHA_HORA = /^(\d{1,2}h\d{0,2})\s+(.*)$/i;

function lerTextoDia(linhas: string[], ref: { mes?: number; ano?: number }, avisos: string[]): MissaLida[] {
  const missas: MissaLida[] = [];
  let data: string | null = null;
  let bloco: { hora: string; linhas: string[] } | null = null;

  const fechar = () => {
    if (!bloco || !data) return;
    const [primeira, ...demais] = bloco.linhas;
    let local = primeira;
    const observacoes: string[] = [];
    let cauda = "";
    if (TEM_TITULO.test(primeira) && !COMECA_TITULO.test(primeira)) {
      const i = primeira.search(TEM_TITULO);
      local = primeira.slice(0, i).trim();
      cauda = [primeira.slice(i).trim(), ...demais].join(" ");
    } else {
      const idx = demais.findIndex((l) => COMECA_TITULO.test(l) && !ehObservacaoComTitulo(l));
      const obs = idx < 0 ? demais : demais.slice(0, idx);
      if (obs.length) observacoes.push(obs.join(" "));
      cauda = idx < 0 ? "" : demais.slice(idx).join(" ");
    }
    const { padre, resto } = separarPresidente(cauda);
    const sep = separarLocal(local);
    const { nomes, vagas } = lerListaNomes(resto);
    if (!padre) avisos.push(`${data.split("-").reverse().join("/")} ${bloco.hora} ${sep.local}: celebrante não encontrado.`);
    missas.push({
      data,
      hora: lerHoraEscala(bloco.hora)!,
      local: sep.local,
      padre,
      observacoes: [...observacoes, ...sep.observacoes],
      nomes,
      vagas,
      origem: "texto-dia",
    });
    bloco = null;
  };

  for (const linha of linhas) {
    const dia = normalizar(linha).match(DIA);
    if (dia && linha.includes("|")) {
      fechar();
      data = montarData(Number(dia[1]), MESES.indexOf(dia[2]) + 1, ref);
      continue;
    }
    const h = linha.match(LINHA_HORA);
    if (h && lerHoraEscala(h[1])) {
      fechar();
      bloco = { hora: h[1], linhas: [h[2]] };
      continue;
    }
    if (bloco) bloco.linhas.push(linha);
    else avisos.push(`Linha ignorada: "${linha}"`);
  }
  fechar();
  return missas;
}

/* ---------------------------- por coroinha ---------------------------- */

const CABECALHO_PESSOA = /^(.+?)\s+(\d+)\s+escalas?$/i;
const LINHA_DATA = /^(\d{1,2})\/(\d{1,2})\s*(?:\([^)]*\))?\s*(?:(\d{1,2}h\d{0,2})\s+)?(.*)$/i;

function lerTextoCoroinha(linhas: string[], ref: { mes?: number; ano?: number }, avisos: string[]) {
  const lidas: LinhaCoroinha[] = [];
  const totais: Record<string, number> = {};
  let pessoa: string | null = null;
  let bloco: { data: string; hora: string | null; linhas: string[] } | null = null;

  const fechar = () => {
    if (!bloco || !pessoa) return;
    const [primeira, ...demais] = bloco.linhas;
    let local = primeira;
    let padre = "";
    const obs: string[] = [];
    if (TEM_TITULO.test(primeira) && !COMECA_TITULO.test(primeira)) {
      const i = primeira.search(TEM_TITULO);
      local = primeira.slice(0, i).trim();
      padre = separarPresidente(primeira.slice(i)).padre;
      obs.push(...demais);
    } else {
      // O celebrante é a última linha que começa com título (as do meio são observações).
      let idx = -1;
      for (let i = demais.length - 1; i >= 0; i--) {
        if (COMECA_TITULO.test(demais[i]) && !ehObservacaoComTitulo(demais[i])) {
          idx = i;
          break;
        }
      }
      if (idx >= 0) {
        padre = separarPresidente(demais.slice(idx).join(" ")).padre;
        obs.push(...demais.slice(0, idx));
      } else obs.push(...demais);
    }
    const sep = separarLocal(local);
    lidas.push({
      nome: pessoa,
      data: bloco.data,
      hora: bloco.hora ? lerHoraEscala(bloco.hora) : null,
      local: sep.local,
      padre,
      observacoes: [...(obs.length ? [obs.join(" ")] : []), ...sep.observacoes],
    });
    bloco = null;
  };

  for (const linha of linhas) {
    const cab = linha.match(CABECALHO_PESSOA);
    if (cab && !/^\d/.test(linha)) {
      fechar();
      pessoa = cab[1].trim();
      totais[pessoa] = Number(cab[2]);
      continue;
    }
    const d = linha.match(LINHA_DATA);
    if (d) {
      fechar();
      const data = montarData(Number(d[1]), Number(d[2]), ref);
      if (!data || !pessoa) {
        avisos.push(`Linha ignorada: "${linha}"`);
        continue;
      }
      bloco = { data, hora: d[3] ?? null, linhas: [d[4]] };
      continue;
    }
    if (/^\d{1,2}h\d{0,2}\b/i.test(linha)) {
      avisos.push(`Linha solta ignorada (provável texto fora de ordem): "${linha}"`);
      continue;
    }
    if (bloco) bloco.linhas.push(linha);
    else avisos.push(`Linha ignorada: "${linha}"`);
  }
  fechar();
  return { lidas, totais };
}

/** Lê texto copiado de qualquer um dos dois modelos de PDF. */
export function lerTextoEscala(texto: string, refPadrao: { mes?: number; ano?: number } = {}): ResultadoLeitura {
  const avisos: string[] = [];
  const detectado = detectarMesAno(texto);
  const ref = detectado.ano ? detectado : refPadrao;
  const linhas = linhasUteis(texto);
  const n = normalizar(texto);
  const porCoroinha =
    /organizacao por coroinha/.test(n) || (!/organizacao por dia/.test(n) && linhas.some((l) => CABECALHO_PESSOA.test(l) && !/^\d/.test(l)));

  if (porCoroinha) {
    const { lidas, totais } = lerTextoCoroinha(linhas, ref, avisos);
    return { origem: "texto-coroinha", ...ref, missas: linhasParaMissas(lidas, "texto-coroinha", avisos), totaisAnunciados: totais, avisos };
  }
  return { origem: "texto-dia", ...ref, missas: lerTextoDia(linhas, ref, avisos), avisos };
}
