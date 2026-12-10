/**
 * Reads the text of a PDF in the browser. The file never leaves the user's machine.
 * pdf.js is loaded on first use, so it doesn't slow down the first page load.
 */

export const MAX_PDF_MB = 20;

export interface PdfText {
  text: string;
  pages: number;
}

export async function readPdf(file: File): Promise<PdfText> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    let page = '';
    for (const item of content.items) {
      if (!('str' in item)) continue;
      page += item.str + (item.hasEOL ? '\n' : ' ');
    }
    pages.push(page);
  }
  const count = doc.numPages;
  await task.destroy();
  return { text: cleanPdfText(pages.join('\n\n')), pages: count };
}

/** Tidies extracted text: no runs of spaces, at most one blank line in a row. */
export function cleanPdfText(text: string): string {
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A PDF made of scanned images has little or no text to extract. */
export const looksScanned = (text: string) => text.replace(/\s/g, '').length < 40;
