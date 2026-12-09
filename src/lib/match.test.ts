import { describe, expect, it } from 'vitest';
import { freshness, rank, score } from './match';
import { parseRequest } from './parseRequest';
import { PEOPLE } from '../data/people';
import { SAMPLE_REQUEST } from '../data/sample';
import type { Person, RoleNeed } from '../types';
import { roleNeed } from './ticket';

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

describe('freshness', () => {
  it('flags stale profiles', () => {
    expect(freshness(person('Felix Huber')).level).toBe('stale');
    expect(freshness(person('Tomás Ribeiro')).level).toBe('stale');
    expect(freshness(person('Sara Lind')).level).toBe('neutral');
    expect(freshness(person('Mira Kowalski'))).toEqual({ level: 'fresh', label: 'Profile updated 1 mo ago' });
    expect(freshness(person('Felix Huber')).label).toBe('Profile 13 mo old');
  });
});
