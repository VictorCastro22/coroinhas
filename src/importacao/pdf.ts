import type { ItemPdf } from "./layout";

/**
 * Extrai o texto POSICIONADO de um PDF (x, y, fonte de cada trecho) no próprio navegador.
 * A biblioteca pdf.js (~1 MB) só é baixada quando alguém escolhe um PDF na área da coordenação.
 */
export async function extrairItensPdf(arquivo: File): Promise<ItemPdf[]> {
  const [pdfjs, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: dados, isEvalSupported: false, disableFontFace: true }).promise;
  const itens: ItemPdf[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const pagina = await doc.getPage(p);
      const altura = pagina.getViewport({ scale: 1 }).height;
      const conteudo = await pagina.getTextContent();
      for (const it of conteudo.items) {
        if (!("str" in it) || !it.str.trim()) continue;
        itens.push({
          pagina: p,
          x: it.transform[4],
          y: altura - it.transform[5],
          largura: it.width,
          altura: it.height,
          fonte: it.fontName,
          texto: it.str,
        });
      }
      pagina.cleanup();
    }
  } finally {
    void doc.destroy();
  }
  return itens;
}
