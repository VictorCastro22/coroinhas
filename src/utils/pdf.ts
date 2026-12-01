import type { Celebracao } from "../types/escala";
import { nomesPadres } from "./compartilhar";
import { rotuloFuncao } from "../dados/cadastros";

/**
 * Gera o PDF da escala dos coroinhas. As bibliotecas de PDF (~400 KB) só são
 * baixadas quando o botão é tocado, para não pesar no carregamento do site.
 */
export async function gerarPdfEscala(lista: Celebracao[], coroinhaChave: string | null, coroinhaNome: string): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text("Escala de Serviço — Coroinhas", 14, 18);
  doc.setFontSize(11);
  doc.text(coroinhaChave ? `Coroinha: ${coroinhaNome}` : "Todos os coroinhas", 14, 26);

  const formatarData = (iso: string) => iso.split("-").reverse().join("/");
  const corpo = lista.map((c) => {
    const coroinhas = coroinhaChave
      ? rotuloFuncao(c.coroinhas.find((e) => !e.vaga && e.chave === coroinhaChave)?.funcao)
      : c.coroinhas.map((e) => (e.vaga ? "A definir" : `${e.nome} (${rotuloFuncao(e.funcao)})`)).join("\n");
    const local = c.observacao ? `${c.local.nome}\n${c.observacao}` : c.local.nome;
    return [formatarData(c.data), c.horaLabel, local, nomesPadres(c), coroinhas];
  });

  autoTable(doc, {
    startY: 32,
    head: [["Data", "Hora", "Local", "Padre", coroinhaChave ? "Função" : "Coroinhas"]],
    body: corpo,
    styles: { fontSize: 9, cellPadding: 2, valign: "middle" },
    headStyles: { fillColor: [83, 80, 67] },
    alternateRowStyles: { fillColor: [249, 246, 236] },
  });

  const sufixo = coroinhaChave ? `-${coroinhaNome.toLowerCase().replace(/\s+/g, "-")}` : "";
  doc.save(`escala-coroinhas${sufixo}.pdf`);
}
