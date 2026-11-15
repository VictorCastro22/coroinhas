import { useEffect, useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Celebracao } from "../types/escala";

/** Duração considerada para marcar uma celebração como "Agora". */
export const DURACAO_MINUTOS = 75;

export type Situacao = "encerrada" | "agora" | "futura";

export function hojeISO(agora: Date = new Date()): string {
  return format(agora, "yyyy-MM-dd");
}

export function situacaoDe(c: Celebracao, agora: Date): Situacao {
  const inicio = c.inicio.getTime();
  const t = agora.getTime();
  if (t < inicio) return "futura";
  if (t <= inicio + DURACAO_MINUTOS * 60_000) return "agora";
  return "encerrada";
}

/** A próxima que ainda NÃO começou. Nunca devolve algo do passado. */
export function proximaDe(lista: Celebracao[], agora: Date): Celebracao | undefined {
  return lista.find((c) => c.inicio.getTime() > agora.getTime());
}

/** "Hoje", "Amanhã", "Ontem" ou "Sábado, 22/11". */
export function rotuloDia(dataISO: string, agora: Date): string {
  if (dataISO === hojeISO(agora)) return "Hoje";
  if (dataISO === hojeISO(addDays(agora, 1))) return "Amanhã";
  if (dataISO === hojeISO(addDays(agora, -1))) return "Ontem";
  const s = format(parseISO(dataISO), "EEEE, dd/MM", { locale: ptBR });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "sábado, 22 de novembro" */
export function dataPorExtenso(dataISO: string): string {
  return format(parseISO(dataISO), "EEEE, dd 'de' MMMM", { locale: ptBR });
}

/** Re-renderiza a cada minuto para atualizar "Agora" / "Próxima" / "Encerrada". */
export function useAgora(intervaloMs = 60_000): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(new Date()), intervaloMs);
    const aoVoltar = () => document.visibilityState === "visible" && setAgora(new Date());
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [intervaloMs]);
  return agora;
}
