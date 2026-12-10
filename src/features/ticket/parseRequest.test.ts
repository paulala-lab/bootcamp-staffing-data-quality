import { describe, expect, it } from 'vitest';
import { parseRequest } from './parseRequest';
import { SAMPLE_REQUEST } from '../request/sample';

describe('parseRequest', () => {
  it('turns the sample request into the expected ticket and 6 questions', () => {
    const { ticket, questions } = parseRequest(SAMPLE_REQUEST);
    const [role] = ticket.roles;
    expect(ticket.roles).toHaveLength(1);

    expect(role.must).toEqual(['Navigation', 'Instrument cluster', 'Design systems']);
    expect(role.nice).toEqual(['German']);
    expect(role.sen).toBe('Senior');
    expect(role.role).toBe('UX Designer');
    expect(ticket.client).toBe('Automotive OEM (confidential)');
    expect(ticket.domain).toBe('Automotive');
    expect(ticket.loc).toBe('Munich, hybrid');
    expect(ticket.lang).toBe('English; German nice-to-have');

    expect(ticket.project).toMatch(/^They're redesigning the navigation/);
    expect(ticket.team).toBe('Lena Hartmann (design director) and Omar Reyes (tech architect)');
    expect(ticket.contact).toBe('Nora Field');

    expect(questions.map((q) => q.field)).toEqual(['start', 'alloc', 'dur', 'loc', 'priority', 'likelihood']);
    // Ambiguous values are left empty until the question is answered.
    expect(ticket.start).toBe('');
    expect(ticket.alloc).toBe('');
    expect(ticket.dur).toBe('');
  });

  it('offers European dates and percent-only allocation', () => {
    const { questions } = parseRequest(SAMPLE_REQUEST);
    const options = (id: string) => questions.find((q) => q.id === id)?.options;
    expect(options('start')).toEqual(['21.12.2026', '04.01.2027', '15.01.2027']);
    expect(options('alloc')).toEqual(['60%', '80%']);
  });

  it('reads clear values directly without asking', () => {
    const { ticket, questions } = parseRequest(
      'Lead engineer in Berlin, start ASAP, 80%, 6 months. Figma is a plus. Priority case, contract signed.',
    );
    expect(ticket.roles[0].role).toBe('Software Engineer');
    expect(ticket.roles[0].sen).toBe('Lead');
    expect(ticket.start).toBe('21.12.2026');
    expect(ticket.alloc).toBe('80%');
    expect(ticket.dur).toBe('6 months');
    expect(ticket.loc).toBe('Berlin');
    expect(ticket.roles[0].nice).toEqual(['Figma']);
    expect(ticket.priority).toBe('Yes');
    expect(ticket.likelihood).toBe('100%');
    expect(questions).toEqual([]);
  });

  it('reads a stated likelihood without mixing it up with allocation', () => {
    const { ticket } = parseRequest('Senior designer, 60%, likelihood 75%, not a priority.');
    expect(ticket.alloc).toBe('60%');
    expect(ticket.likelihood).toBe('75%');
    expect(ticket.priority).toBe('No');
  });

  it('asks for the role when it cannot tell', () => {
    const { questions } = parseRequest('Someone for 3 months in Helsinki.');
    expect(questions.map((q) => q.id)).toContain('role');
  });

  it('treats German as a requirement when it is not called nice', () => {
    const { ticket } = parseRequest('Senior UX designer, German required, Munich.');
    expect(ticket.lang).toBe('English and German');
    expect(ticket.roles[0].nice).not.toContain('German');
  });

  it('reads a contact only from a contact line, not from "contacts" in a sentence', () => {
    expect(parseRequest('Companies find them through personal contacts and scattered web pages.').ticket.contact).toBe(
      '',
    );
    expect(parseRequest('A catalogue (capacity, contact person), and a quote flow.').ticket.contact).toBe('');
    expect(parseRequest('Senior UX designer. Contact person: Nora Field.').ticket.contact).toBe('Nora Field');
  });
});
