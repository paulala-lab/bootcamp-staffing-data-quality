import { pdfToTemplate } from './pdfTemplate';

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
    pages.push(joinItems(content.items.flatMap((item) => ('str' in item ? [item] : []))));
  }
  const count = doc.numPages;
  await task.destroy();
  return { text: pdfToTemplate(cleanPdfText(pages.join('\n\n'))), pages: count };
}

/** The parts of a pdf.js text item this file uses. */
export interface PdfItem {
  str: string;
  hasEOL: boolean;
  width: number;
  height: number;
  /** [scaleX, skewY, skewX, scaleY, x, y] */
  transform: number[];
}

/**
 * Joins a page's text items into lines. A space goes only where the page shows a gap:
 * pdf.js gives ligatures such as "ffi" in "staffing" as items of their own, and a space
 * around every item would print "sta ffi ng".
 */
export function joinItems(items: PdfItem[]): string {
  let text = '';
  let prev: PdfItem | null = null;
  for (const item of items) {
    if (prev && !prev.hasEOL && needsSpace(prev, item)) text += ' ';
    text += item.str + (item.hasEOL ? '\n' : '');
    prev = item;
  }
  return text;
}

function needsSpace(prev: PdfItem, item: PdfItem): boolean {
  if (!prev.str || !item.str || /\s$/.test(prev.str) || /^\s/.test(item.str)) return false;
  const [, , , , prevX, prevY] = prev.transform;
  const [size, , , , x, y] = item.transform;
  if (Math.abs(y - prevY) > 1) return true; // a new line without an end-of-line mark
  const gap = x - (prevX + prev.width);
  return gap > (Math.abs(size) || item.height || 10) * 0.15;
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
