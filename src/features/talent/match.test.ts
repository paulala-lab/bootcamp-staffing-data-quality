import { describe, expect, it } from 'vitest';
import { freshness, rank, roleFamily, score } from './match';
import { parseRequest } from '../ticket/parseRequest';
import { PEOPLE } from './people';
import { SAMPLE_REQUEST } from '../request/sample';
import type { Person, RoleNeed } from '../../shared/types';
import { roleNeed } from '../../shared/ticket';

/** The sample ticket's only role, with every question answered with its first option. */
function sampleTicket(): RoleNeed {
  const { ticket, questions } = parseRequest(SAMPLE_REQUEST);
  for (const q of questions) {
    if (q.field === 'role') ticket.roles[0].role = q.options[0];
    else ticket[q.field] = q.options[0];
  }
  return roleNeed(ticket, 0);
}

const person = (name: string): Person => {
  const p = PEOPLE.find((x) => x.name === name);
  if (!p) throw new Error(`No person ${name}`);
  return p;
};

describe('score', () => {
  it('ranks Mira above Tomás for the sample ticket', () => {
    const ticket = sampleTicket();
    const mira = score(person('Mira Kowalski'), ticket);
    const tomas = score(person('Tomás Ribeiro'), ticket);
    expect(mira.pct).toBeGreaterThan(tomas.pct);

    const order = rank(PEOPLE, ticket).map((r) => r.person.name);
    expect(order.indexOf('Mira Kowalski')).toBeLessThan(order.indexOf('Tomás Ribeiro'));
  });

  it('explains direct, transferable and growth matches', () => {
    const { reasons } = score(person('Mira Kowalski'), sampleTicket());
    expect(reasons).toContainEqual({ kind: 'ok', text: 'Instrument cluster' });
    expect(reasons).toContainEqual({ kind: 'tr', text: 'Automotive HMI transfers to Navigation' });
    expect(reasons).toContainEqual({ kind: 'gr', text: 'Wants to grow in Navigation' });
  });

  it('flags missing capacity and shows how late someone is free', () => {
    const ticket = sampleTicket(); // start 21 Dec 2026, 60%
    const tomas = score(person('Tomás Ribeiro'), ticket);
    expect(tomas.availability).toBe('Available from start');

    const sara = score(person('Sara Lind'), { ...ticket, alloc: '80%' });
    expect(sara.reasons).toContainEqual({ kind: 'no', text: 'Only 50% capacity' });
    expect(sara.availability).toBe('Free from 1 Mar, 70 days late');
  });

  it('penalises missing German when German is required', () => {
    const ticket = { ...sampleTicket(), lang: 'English and German' };
    const { reasons } = score(person('Hanna Virtanen'), ticket);
    expect(reasons).toContainEqual({ kind: 'no', text: 'No German' });
  });

  it('keeps the score between 0 and 98', () => {
    for (const p of PEOPLE) {
      const { pct } = score(p, sampleTicket());
      expect(pct).toBeGreaterThanOrEqual(0);
      expect(pct).toBeLessThanOrEqual(98);
    }
  });
});

describe('role type', () => {
  it('reads the kind of work from a title', () => {
    expect(roleFamily('Senior UX Designer')).toBe('design');
    expect(roleFamily('Bootcamp Design Lead')).toBe('design');
    expect(roleFamily('AI Engineer')).toBe('engineering');
    expect(roleFamily('Data Engineer')).toBe('data');
    expect(roleFamily('Project manager')).toBeNull();
  });

  const aiEngineer = (): RoleNeed => ({
    ...sampleTicket(),
    role: 'AI Engineer',
    sen: 'Mid',
    must: ['Prototyping', 'LLMs & agents'],
    nice: [],
  });

  it('puts engineers first for an engineering role', () => {
    const order = rank(PEOPLE, aiEngineer()).map((r) => r.person.name);
    expect(order[0]).toBe('Daniel Okafor');
  });

  it('caps designers for an engineering role and says why', () => {
    const lukas = score(person('Lukas Brandt'), aiEngineer());
    expect(lukas.pct).toBeLessThanOrEqual(30);
    expect(lukas.reasons).toContainEqual({ kind: 'no', text: 'Different role: Senior Product Designer' });
  });

  it('lets a data engineer step into an engineering role', () => {
    // Not capped like an off-role match: with the right skills a data engineer still scores high.
    const pekka = score(person('Pekka Saari'), { ...aiEngineer(), must: ['Python', 'Automation'] });
    expect(pekka.reasons).toContainEqual({ kind: 'tr', text: 'Data Engineer can step into AI Engineer' });
    expect(pekka.pct).toBeGreaterThan(50);
  });

  it('keeps engineers off the shortlist for a design role', () => {
    const top3 = rank(PEOPLE, sampleTicket()).slice(0, 3).map((r) => r.person.title);
    expect(top3.every((t) => roleFamily(t) === 'design')).toBe(true);
  });
});

describe('freshness', () => {
  it('flags stale profiles', () => {
    expect(freshness(person('Felix Huber')).level).toBe('stale');
    expect(freshness(person('Tomás Ribeiro')).level).toBe('stale');
    expect(freshness(person('Sara Lind')).level).toBe('neutral');
    expect(freshness(person('Mira Kowalski'))).toEqual({ level: 'fresh', label: 'Profile updated 1 mo ago' });
    expect(freshness(person('Felix Huber')).label).toBe('Profile 13 mo old');
  });
});
