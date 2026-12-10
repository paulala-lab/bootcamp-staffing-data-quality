import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { parseRequest } from '../ticket/parseRequest';
import { checklist } from './checklist';
import { pdfToTemplate } from './pdfTemplate';
import { cleanPdfText, joinItems, type PdfItem } from './readPdf';
import AUTOMOTIVE_PDF from '../../../docs/mock-requests/automotive-staffing-request.pdf?inline';
import AUTOMOTIVE_TXT from '../../../docs/mock-requests/automotive-staffing-request.txt?raw';
import FJORDWAY_PDF from '../../../docs/mock-requests/fjordway-staffing-ticket.pdf?inline';
import FJORDWAY_TXT from '../../../docs/mock-requests/fjordway-staffing-ticket.txt?raw';
import NORTHBANK_PDF from '../../../docs/mock-requests/northbank-staffing-ticket.pdf?inline';
import NORTHBANK_TXT from '../../../docs/mock-requests/northbank-staffing-ticket.txt?raw';
import NRI_PDF from '../../../docs/mock-requests/nri-staffing-ticket.pdf?inline';
import NRI_TXT from '../../../docs/mock-requests/nri-staffing-ticket.txt?raw';

/** Reads a PDF the way the Request page does, with the Node build of pdf.js. */
async function readMock(dataUrl: string): Promise<string> {
  const data = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
  const task = getDocument({ data });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(joinItems(items.flatMap((item) => ('str' in item ? [item] : []))));
  }
  await task.destroy();
  return pdfToTemplate(cleanPdfText(pages.join('\n\n')));
}

const item = (str: string, x: number, width: number, hasEOL = false): PdfItem => ({
  str,
  hasEOL,
  width,
  height: 10,
  transform: [10, 0, 0, 10, x, 700],
});

describe('joinItems', () => {
  it('keeps a ligature inside its word', () => {
    expect(joinItems([item('sta', 0, 15), item('ffi', 15, 5), item('ng', 20, 10)])).toBe('staffing');
  });

  it('adds a space only where the page shows a gap', () => {
    expect(joinItems([item('Senior', 0, 30), item('UX', 36, 10, true), item('Munich', 0, 30)])).toBe(
      'Senior UX\nMunich',
    );
  });
});

describe('pdfToTemplate', () => {
  it('turns headings back into template labels and joins wrapped values', () => {
    const pdf = [
      'CLIENT',
      'Northbank',
      'DOMAIN',
      'Fintech',
      'DURATION',
      '4 months, in two-',
      'week sprints',
      'TEAM',
      'New',
    ];
    expect(pdfToTemplate(pdf.join('\n'))).toBe(
      'Client: Northbank\nDomain: Fintech\nDuration: 4 months, in two-week sprints\nTeam: New',
    );
  });

  it('marks role requirements as bullets and keeps group headings apart', () => {
    const pdf = [
      'CLIENT',
      'Northbank',
      'TEAM',
      'New',
      'LANGUAGE',
      'English',
      'Skills / roles',
      'App build',
      '1. Frontend developer',
      '4+ years in frontend development with React and',
      'TypeScript.',
      'Has built dashboards.',
      'Data build',
      '1. AI engineer',
      '3+ years in AI engineering.',
    ];
    expect(pdfToTemplate(pdf.join('\n')).split('\n').slice(3)).toEqual([
      'Skills/Roles:',
      '',
      'App build',
      '1. Frontend developer',
      '   * 4+ years in frontend development with React and TypeScript.',
      '   * Has built dashboards.',
      '',
      'Data build',
      '1. AI engineer',
      '   * 3+ years in AI engineering.',
    ]);
  });

  it('joins a free-text message back into one paragraph, keeping a heading in capitals apart', () => {
    expect(pdfToTemplate('MESSAGE\nSenior UX designer in Munich\nfrom January.\nContact: Nora Field.')).toBe(
      'MESSAGE\nSenior UX designer in Munich from January. Contact: Nora Field.',
    );
  });
});

describe('mock request PDFs', () => {
  const mocks = {
    northbank: [NORTHBANK_PDF, NORTHBANK_TXT],
    nri: [NRI_PDF, NRI_TXT],
    fjordway: [FJORDWAY_PDF, FJORDWAY_TXT],
    automotive: [AUTOMOTIVE_PDF, AUTOMOTIVE_TXT],
  };
  for (const [name, [pdfUrl, txt]] of Object.entries(mocks)) {
    it(`${name}: the PDF gives the same ticket and checklist as the text`, async () => {
      const pdf = await readMock(pdfUrl);
      expect(pdf).not.toMatch(/ (ffi|ff|fi|fl) /);
      expect(parseRequest(pdf)).toEqual(parseRequest(txt));
      // Same status for every field. Wording can differ: the PDF says "Yes (priority account…)" where the text says "Y".
      const statuses = (text: string) => checklist(text).map(({ id, status }) => `${id}: ${status}`);
      expect(statuses(pdf)).toEqual(statuses(txt));
    });
  }
});

describe('demo request with gaps', () => {
  // Fjordway leaves things out on purpose, so a demo shows the ticket step's questions, red outlines and publish check.
  it('asks about the unclear fields and leaves the missing ones empty', () => {
    const { ticket, questions } = parseRequest(FJORDWAY_TXT);
    expect(questions.map((q) => q.id)).toEqual(['start', 'alloc', 'dur', 'remote', 'priority', 'likelihood']);
    expect([ticket.domain, ticket.team, ticket.contact, ticket.roles[1].sen]).toEqual(['', '', '', '']);
    expect(ticket.lang).toBe('English; Swedish nice-to-have');
  });
});
