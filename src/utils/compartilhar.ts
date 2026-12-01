import type { Celebracao } from "../types/escala";
import { dataPorExtenso } from "./datas";

const NOME_TIPO: Record<Celebracao["tipo"], string> = { missa: "Missa", confissao: "Confissão" };

function site(caminho = ""): string {
  return `${window.location.origin}${caminho}`;
}

function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function nomesPadres(c: Celebracao): string {
  return c.padres.map((p) => p.nome).join(" e ");
}

export function textoCelebracao(c: Celebracao): string {
  const caminho = c.tipo === "missa" ? "/calendario-missas" : "/calendario-confissoes";
  return [
    `⛪ *${NOME_TIPO[c.tipo]}* — ${capitalizar(dataPorExtenso(c.data))} às ${c.horaLabel}`,
    `📍 ${c.local.nome}`,
    `🙏 ${nomesPadres(c)}`,
    ...(c.observacao ? [`✨ ${c.observacao}`] : []),
    `🗺️ ${c.local.mapa}`,
    "",
    `Mais horários: ${site(caminho)}`,
  ].join("\n");
}

/** Lista de celebrações (ex.: "Missas de hoje" ou "Minha escala"). */
export function textoLista(titulo: string, lista: Celebracao[], funcaoDe?: (c: Celebracao) => string | undefined): string {
  const linhas = lista.map((c) => {
    const funcao = funcaoDe?.(c);
    return `• ${capitalizar(dataPorExtenso(c.data))}, ${c.horaLabel} — ${c.local.nome} (${nomesPadres(c)})${funcao ? ` — ${funcao}` : ""}`;
  });
  return [`⛪ *${titulo}*`, "", ...linhas, "", `Paróquia N. Sra. da Penha — ${site()}`].join("\n");
}

/**
 * Abre o menu de compartilhamento nativo do celular (WhatsApp, Telegram…).
 * Sem suporte (computador), abre o WhatsApp Web com o texto pronto.
 */
export async function compartilhar(texto: string, titulo = "Paróquia N. Sra. da Penha"): Promise<void> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: titulo, text: texto });
      return;
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
}
