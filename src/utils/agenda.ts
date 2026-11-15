import type { Celebracao } from "../types/escala";
import { DURACAO_MINUTOS } from "./datas";
import { nomesPadres } from "./compartilhar";

function dataIcs(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
}

function escapar(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** Gera e baixa um arquivo .ics (abre direto no calendário do celular). */
export function baixarAgenda(lista: Celebracao[], nomeArquivo: string, detalheDe?: (c: Celebracao) => string | undefined): void {
  const agora = dataIcs(new Date());
  const eventos = lista.map((c) => {
    const fim = new Date(c.inicio.getTime() + DURACAO_MINUTOS * 60_000);
    const detalhe = detalheDe?.(c);
    return [
      "BEGIN:VEVENT",
      `UID:${escapar(c.id)}@paroquia-penha`,
      `DTSTAMP:${agora}`,
      `DTSTART:${dataIcs(c.inicio)}`,
      `DTEND:${dataIcs(fim)}`,
      `SUMMARY:${escapar(`${c.tipo === "missa" ? "Missa" : "Confissão"} — ${c.local.nome}${detalhe ? ` (${detalhe})` : ""}`)}`,
      `LOCATION:${escapar(c.local.nome)}`,
      `DESCRIPTION:${escapar(`${nomesPadres(c)}\n${c.local.mapa}`)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      "DESCRIPTION:Lembrete",
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Paroquia Penha//Escala//PT", "CALSCALE:GREGORIAN", ...eventos, "END:VCALENDAR"].join("\r\n");

  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
