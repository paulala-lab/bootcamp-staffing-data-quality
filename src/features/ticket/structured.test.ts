import { describe, expect, it } from 'vitest';
import { parseRequest } from './parseRequest';
import { readLabels, readStart, roleBlocks, roleTitleOf, seniorityOf } from './structured';
import { SLACK_TICKET } from '../request/sample';
// The fictional mock requests, as plain text (the same content as the PDFs next to them).
import NORTHBANK from '../../../docs/mock-requests/northbank-staffing-ticket.txt?raw';
import NRI from '../../../docs/mock-requests/nri-staffing-ticket.txt?raw';

const summary = (text: string) => parseRequest(text).ticket.roles.map((r) => `${r.sen} ${r.role}`);

describe('multi-role template requests', () => {
  it('reads all 4 Northbank roles with their seniority', () => {
    expect(summary(NORTHBANK)).toEqual([
      'Lead Product Designer',
      'Senior UX/UI Designer',
      'Mid AI Engineer',
      'Mid Frontend Developer',
    ]);
  });

  it('reads all 4 NRI roles with their seniority', () => {
    expect(summary(NRI)).toEqual([
      'Lead Service Designer',
      'Senior UX/UI Designer',
      'Lead Developer / Tech Lead',
      'Mid AI / Data Engineer',
    ]);
  });

  it('reads each role its own skills, with "a plus" as nice-to-have', () => {
    const [lead, senior, ai, frontend] = parseRequest(NORTHBANK).ticket.roles;
    expect(lead.must).toEqual(expect.arrayContaining(['User research', 'Information architecture', 'Design systems']));
    expect(senior.must).toEqual(expect.arrayContaining(['Dashboard design', 'Data visualisation']));
    expect(ai.must).toEqual(expect.arrayContaining(['LLMs & agents', 'Python', 'Data pipelines', 'AI evaluation']));
    expect(frontend.must).toEqual(expect.arrayContaining(['React', 'TypeScript', 'Design systems']));
    // Skills of one role don't leak into another
    expect(frontend.must).not.toContain('Python');
  });

  it('fills the case fields from their template lines', () => {
    const { ticket, questions } = parseRequest(NORTHBANK);
    expect(ticket.client).toBe('Northbank');
    expect(ticket.domain).toBe('Fintech');
    expect(ticket.dur).toBe('4 months');
    expect(ticket.lang).toBe('English');
    expect(ticket.loc).toBe('London, hybrid');
    expect(ticket.project).toMatch(/^Northbank wants to make its app simpler/);
    // Left open on purpose, so a demo has questions to answer: a month-only start, an allocation
    // that changes, no priority line and no likelihood.
    expect([ticket.priority, ticket.start, ticket.alloc]).toEqual(['', '', '']);
    expect(questions.map((q) => q.id)).toEqual(['start', 'alloc', 'priority', 'likelihood']);
  });

  it('asks about a month-only start and an allocation that changes', () => {
    const { ticket, questions } = parseRequest(NRI);
    const q = (id: string) => questions.find((x) => x.id === id);
    expect(ticket.start).toBe('');
    expect(q('start')?.options).toEqual(['01.03.2027', '15.03.2027']);
    expect(ticket.alloc).toBe('');
    expect(q('alloc')?.options).toEqual(['100%', '60%']);
    expect(ticket.dur).toBe('9 months');
    expect(ticket.lang).toBe('English and Finnish');
    expect(ticket.loc).toBe('Espoo, hybrid');
    expect(ticket.domain).toBe('Public sector & research');
  });

  it('reads the Slack template sample, with German as nice-to-have', () => {
    const { ticket } = parseRequest(SLACK_TICKET);
    expect(ticket.roles.map((r) => `${r.sen} ${r.role}`)).toEqual(['Senior Service Designer', 'Mid Full-Stack Developer']);
    expect(ticket.roles[0].nice).toContain('German');
    expect(ticket.roles[1].must).toEqual(expect.arrayContaining(['React', 'TypeScript', 'Node.js']));
    expect(ticket.lang).toBe('English; German nice-to-have');
    expect(ticket.alloc).toBe('80%');
    expect(ticket.likelihood).toBe('70%');
    expect(ticket.loc).toBe('Hamburg, hybrid');
  });

  it('gives roles ids that the "Add role" button does not reuse', () => {
    expect(parseRequest(NORTHBANK).ticket.roles.map((r) => r.id)).toEqual(['req-1', 'req-2', 'req-3', 'req-4']);
  });
});

describe('structured helpers', () => {
  it('finds template labels, ignoring the text in brackets', () => {
    const labels = readLabels('*Priority case (priority account + matches our offering): Y\nTeam (already staffed): New');
    expect(labels).toEqual({ priority: 'Y', team: 'New' });
  });

  it('has no roles for a free-text request', () => {
    expect(roleBlocks('Senior UX designer in Munich, 1. start ASAP')).toEqual([]);
  });

  it('reads the title and seniority of a role', () => {
    expect(roleTitleOf({ title: 'Service Designer, senior', bullets: [] })).toBe('Service Designer');
    expect(seniorityOf({ title: 'AI engineer', bullets: ['2+ years in Python.'] })).toBe('Junior');
  });

  it('reads written start dates', () => {
    expect(readStart('1 February 2027')).toEqual({ date: '01.02.2027' });
    expect(readStart('15.01.2027')).toEqual({ date: '15.01.2027' });
    expect(readStart('TBD, probably early February 2027')).toEqual({ month: [2, 2027] });
    expect(readStart('ASAP')).toEqual({});
  });
});
