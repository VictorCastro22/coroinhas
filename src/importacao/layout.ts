import { normalizar } from "../utils/normalizar";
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

/** Um pedaço de texto do PDF com sua posição (y cresce para baixo). */
export interface ItemPdf {
  pagina: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
  fonte: string;
  texto: string;
}

/** Tolerância vertical: textos até 4pt abaixo/acima da âncora contam como da mesma linha. */
const TOL = 4;

interface Linha {
  y: number;
  itens: ItemPdf[];
}

/** Junta itens de uma célula em linhas e devolve o texto de cada linha. */
function linhasDe(itens: ItemPdf[]): { texto: string; altura: number; fonte: string }[] {
  const ordenados = [...itens].sort((a, b) => a.pagina - b.pagina || a.y - b.y || a.x - b.x);
  const linhas: (Linha & { pagina: number })[] = [];
  for (const it of ordenados) {
    const ultima = linhas[linhas.length - 1];
    if (ultima && ultima.pagina === it.pagina && Math.abs(ultima.y - it.y) <= 2) ultima.itens.push(it);
    else linhas.push({ pagina: it.pagina, y: it.y, itens: [it] });
  }
  return linhas.map((l) => {
    const itens = l.itens.sort((a, b) => a.x - b.x);
    let texto = "";
    let fim = -Infinity;
    for (const it of itens) {
      const separa = texto && !texto.endsWith(" ") && it.x - fim > 0.8;
      texto += (separa ? " " : "") + it.texto;
      fim = it.x + it.largura;
    }
    return { texto: texto.replace(/\s+/g, " ").trim(), altura: Math.min(...itens.map((i) => i.altura)), fonte: itens[0].fonte };
  });
}

type Evento<T> = { pagina: number; y: number; tipo: "cabecalho" } | { pagina: number; y: number; tipo: "linha"; linha: T };

/**
 * Distribui os itens soltos entre as "linhas da tabela": cada item pertence à última âncora
 * (horário/data) acima dele na mesma página. Itens no topo de uma página, antes de qualquer
 * âncora, continuam a última linha da página anterior (célula quebrada entre páginas).
 * Isso também corrige textos editados no PDF que aparecem fora de ordem no arquivo.
 */
function distribuir<T extends { itens: ItemPdf[] }>(eventos: Evento<T>[], soltos: ItemPdf[], avisos: string[]) {
  const porPagina = new Map<number, Evento<T>[]>();
  for (const e of eventos) porPagina.set(e.pagina, [...(porPagina.get(e.pagina) ?? []), e]);
  for (const lista of porPagina.values()) lista.sort((a, b) => a.y - b.y);
  const paginas = [...porPagina.keys()].sort((a, b) => a - b);

  const ultimaLinhaAntes = (pagina: number): T | null => {
    for (let i = paginas.length - 1; i >= 0; i--) {
      if (paginas[i] >= pagina) continue;
      const ev = porPagina.get(paginas[i])!;
      for (let j = ev.length - 1; j >= 0; j--) {
        const e = ev[j];
        if (e.tipo === "linha") return e.linha;
      }
    }
    return null;
  };

  for (const it of soltos) {
    const ev = porPagina.get(it.pagina) ?? [];
    let alvo: Evento<T> | null = null;
    for (const e of ev) {
      if (e.y <= it.y + TOL) alvo = e;
      else break;
    }
    if (alvo?.tipo === "linha") alvo.linha.itens.push(it);
    else if (!alvo) {
      const anterior = ultimaLinhaAntes(it.pagina);
      if (anterior) anterior.itens.push(it);
      else avisos.push(`Texto ignorado (fora da tabela): "${it.texto}"`);
    } else if (it.y > alvo.y + TOL) {
      avisos.push(`Texto ignorado (entre cabeçalhos): "${it.texto}"`);
    }
  }
}

const DIA_CABECALHO = new RegExp(`^(\\d{1,2})\\s+(${MESES.join("|")})\\b`);

/* ------------------------------------------------------------------ */
/* Modelo "organização por dia"                                        */
/* ------------------------------------------------------------------ */

interface LinhaDia {
  data: string;
  hora: string;
  colunas: { local: number; presidente: number; coroinhas: number };
  itens: ItemPdf[];
}

function lerModeloDia(itens: ItemPdf[], ref: { mes?: number; ano?: number }, avisos: string[]): MissaLida[] {
  const eventos: Evento<LinhaDia>[] = [];
  const soltos: ItemPdf[] = [];
  const linhas: LinhaDia[] = [];
  let data: string | null = null;
  let colunas: LinhaDia["colunas"] | null = null;

  const ordenados = [...itens].sort((a, b) => a.pagina - b.pagina || a.y - b.y || a.x - b.x);
  // Colunas: pegas da linha de cabeçalho "Horário | Local | Presidente | Coroinhas".
  const cabecalhos = new Map<string, ItemPdf[]>();
  for (const it of ordenados) {
    const n = normalizar(it.texto);
    if (["horario", "local", "presidente", "coroinhas"].includes(n)) {
      const chave = `${it.pagina}:${Math.round(it.y)}`;
      cabecalhos.set(chave, [...(cabecalhos.get(chave) ?? []), it]);
    }
  }
  const ehCabecalho = new Set<ItemPdf>();
  const colunasPorLinha = new Map<string, LinhaDia["colunas"]>();
  for (const [chave, grupo] of cabecalhos) {
    const x = (nome: string) => grupo.find((g) => normalizar(g.texto) === nome)?.x;
    const local = x("local");
    const presidente = x("presidente");
    const coroinhas = x("coroinhas");
    if (local != null && presidente != null && coroinhas != null) {
      grupo.forEach((g) => ehCabecalho.add(g));
      colunasPorLinha.set(chave, { local, presidente, coroinhas });
    }
  }

  for (const it of ordenados) {
    const n = normalizar(it.texto);
    const dia = n.match(DIA_CABECALHO);
    if (dia && it.texto.includes("|")) {
      data = montarData(Number(dia[1]), MESES.indexOf(dia[2]) + 1, ref);
      eventos.push({ pagina: it.pagina, y: it.y, tipo: "cabecalho" });
      continue;
    }
    if (ehCabecalho.has(it)) {
      const c = colunasPorLinha.get(`${it.pagina}:${Math.round(it.y)}`);
      if (c) colunas = c;
      if (normalizar(it.texto) === "horario") eventos.push({ pagina: it.pagina, y: it.y, tipo: "cabecalho" });
      continue;
    }
    const hora = colunas && it.x < colunas.local - 2 ? lerHoraEscala(it.texto) : null;
    if (hora && colunas) {
      if (!data) {
        avisos.push(`Horário "${it.texto}" sem dia antes dele — ignorado.`);
        continue;
      }
      const linha: LinhaDia = { data, hora, colunas, itens: [] };
      linhas.push(linha);
      eventos.push({ pagina: it.pagina, y: it.y, tipo: "linha", linha });
      continue;
    }
    soltos.push(it);
  }
  distribuir(eventos, soltos, avisos);

  return linhas.map((l) => {
    const { local: xl, presidente: xp, coroinhas: xc } = l.colunas;
    const col = (it: ItemPdf) => (it.x >= xc - 2 ? "c" : it.x >= xp - 2 ? "p" : it.x >= xl - 2 ? "l" : "h");
    const celula = (c: string) => linhasDe(l.itens.filter((i) => col(i) === c));

    const [primeira, ...resto] = celula("l");
    const { local, observacoes } = separarLocal(primeira?.texto ?? "");
    const obs = resto.map((r) => r.texto).join(" ").trim();
    const padre = celula("p")
      .map((r) => r.texto)
      .join(" ");
    const { nomes, vagas } = lerListaNomes(
      celula("c")
        .map((r) => r.texto)
        .join(" "),
    );
    return {
      data: l.data,
      hora: l.hora,
      local,
      padre,
      observacoes: [...(obs ? [obs] : []), ...observacoes],
      nomes,
      vagas,
      origem: "pdf-dia",
    } satisfies MissaLida;
  });
}

/* ------------------------------------------------------------------ */
/* Modelo "organização por coroinha"                                   */
/* ------------------------------------------------------------------ */

interface LinhaPessoa {
  nome: string;
  data: string;
  colunas: { horario: number; local: number; presidente: number };
  itens: ItemPdf[];
}

function lerModeloCoroinha(itens: ItemPdf[], ref: { mes?: number; ano?: number }, avisos: string[]) {
  const ordenados = [...itens].sort((a, b) => a.pagina - b.pagina || a.y - b.y || a.x - b.x);
  const eventos: Evento<LinhaPessoa>[] = [];
  const soltos: ItemPdf[] = [];
  const linhas: LinhaPessoa[] = [];
  const totais: Record<string, number> = {};
  let pessoa: string | null = null;
  let colunas: LinhaPessoa["colunas"] | null = null;
  const usados = new Set<ItemPdf>();

  for (const it of ordenados) {
    if (usados.has(it)) continue;
    const n = normalizar(it.texto);

    // Cabeçalho da pessoa: "Nome Completo ............ 10 escalas"
    const total = n.match(/^(\d+) escalas?$/);
    if (total) {
      const nomeItens = ordenados.filter((o) => o.pagina === it.pagina && Math.abs(o.y - it.y) <= 2 && o !== it && o.x < it.x);
      nomeItens.forEach((o) => usados.add(o));
      pessoa = nomeItens
        .sort((a, b) => a.x - b.x)
        .map((o) => o.texto)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (pessoa) totais[pessoa] = Number(total[1]);
      eventos.push({ pagina: it.pagina, y: it.y, tipo: "cabecalho" });
      continue;
    }
    if (n === "data") {
      const mesmaLinha = ordenados.filter((o) => o.pagina === it.pagina && Math.abs(o.y - it.y) <= 2);
      const x = (nome: string) => mesmaLinha.find((g) => normalizar(g.texto) === nome)?.x;
      const h = x("horario");
      const l = x("local");
      const p = x("presidente");
      if (h != null && l != null && p != null) {
        colunas = { horario: h, local: l, presidente: p };
        mesmaLinha.forEach((o) => usados.add(o));
        eventos.push({ pagina: it.pagina, y: it.y, tipo: "cabecalho" });
        continue;
      }
    }
    const dm = colunas && it.x < colunas.horario - 2 ? it.texto.match(/^(\d{1,2})\/(\d{1,2})\b/) : null;
    if (dm && colunas) {
      const data = montarData(Number(dm[1]), Number(dm[2]), ref);
      if (!pessoa || !data) {
        avisos.push(`Linha "${it.texto}" sem coroinha identificado — ignorada.`);
        continue;
      }
      const linha: LinhaPessoa = { nome: pessoa, data, colunas, itens: [] };
      linhas.push(linha);
      eventos.push({ pagina: it.pagina, y: it.y, tipo: "linha", linha });
      continue;
    }
    soltos.push(it);
  }
  // O nome do cabeçalho pode ter sido empurrado para "soltos" antes de achar o "N escalas".
  distribuir(
    eventos,
    soltos.filter((s) => !usados.has(s)),
    avisos,
  );

  const lidas: LinhaCoroinha[] = linhas.map((l) => {
    const { horario: xh, local: xl, presidente: xp } = l.colunas;
    const col = (it: ItemPdf) => (it.x >= xp - 2 ? "p" : it.x >= xl - 2 ? "l" : it.x >= xh - 2 ? "h" : "d");
    const celula = (c: string) => linhasDe(l.itens.filter((i) => col(i) === c));
    const [primeira, ...resto] = celula("l");
    const { local, observacoes } = separarLocal(primeira?.texto ?? "");
    const obs = resto.map((r) => r.texto).join(" ").trim();
    const horaTexto = celula("h")[0]?.texto ?? "";
    return {
      nome: l.nome,
      data: l.data,
      hora: lerHoraEscala(horaTexto),
      local,
      padre: celula("p")
        .map((r) => r.texto)
        .join(" "),
      observacoes: [...(obs ? [obs] : []), ...observacoes],
    };
  });
  return { linhas: lidas, totais };
}

/** Agrupa as linhas por pessoa em missas (mesmo dia + hora + local). */
export function linhasParaMissas(linhas: LinhaCoroinha[], origem: MissaLida["origem"], avisos: string[]): MissaLida[] {
  const mapa = new Map<string, MissaLida>();
  for (const l of linhas) {
    if (!l.hora) {
      avisos.push(`${l.nome}: ${l.data.split("-").reverse().join("/")} em ${l.local} está sem horário — ignorado.`);
      continue;
    }
    const chave = `${l.data}|${l.hora}|${normalizar(l.local)}`;
    const m = mapa.get(chave);
    if (m) {
      if (!m.nomes.includes(l.nome)) m.nomes.push(l.nome);
    } else {
      mapa.set(chave, { data: l.data, hora: l.hora, local: l.local, padre: l.padre, observacoes: l.observacoes, nomes: [l.nome], vagas: 0, origem });
    }
  }
  return [...mapa.values()];
}

/** Lê os itens posicionados de um PDF de escala (detecta o modelo sozinho). */
export function lerItensPdf(itens: ItemPdf[], refPadrao: { mes?: number; ano?: number } = {}): ResultadoLeitura {
  const avisos: string[] = [];
  const textoTodo = itens.map((i) => i.texto).join("\n");
  const detectado = detectarMesAno(textoTodo);
  const ref = detectado.ano ? detectado : refPadrao;
  if (!detectado.ano) avisos.push("Não encontrei o mês/ano no PDF (ex.: “Dezembro de 2026”); usei o mês escolhido na tela. Confira as datas.");

  const uteis = itens.filter((i) => i.texto.trim() && !ehBoilerplate(i.texto));
  const n = normalizar(textoTodo);
  const porCoroinha = /organizacao por coroinha/.test(n) || (!/organizacao por dia/.test(n) && uteis.some((i) => /^\d+ escalas?$/i.test(i.texto.trim())));

  if (porCoroinha) {
    const { linhas, totais } = lerModeloCoroinha(uteis, ref, avisos);
    // Confere a quantidade anunciada no cabeçalho de cada pessoa.
    const contagem: Record<string, number> = {};
    linhas.forEach((l) => (contagem[l.nome] = (contagem[l.nome] ?? 0) + 1));
    for (const [nome, total] of Object.entries(totais)) {
      if ((contagem[nome] ?? 0) !== total) avisos.push(`${nome}: o PDF diz ${total} escala(s), mas li ${contagem[nome] ?? 0}.`);
    }
    return { origem: "pdf-coroinha", ...ref, missas: linhasParaMissas(linhas, "pdf-coroinha", avisos), totaisAnunciados: totais, avisos };
  }
  return { origem: "pdf-dia", ...ref, missas: lerModeloDia(uteis, ref, avisos), avisos };
}
