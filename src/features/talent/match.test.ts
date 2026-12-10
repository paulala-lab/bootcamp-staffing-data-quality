import { describe, expect, it } from 'vitest';
import { freshness, matchGoal, rank, roleFamily, score, statusOf } from './match';
import { parseRequest } from '../ticket/parseRequest';
import { PEOPLE } from './people';
import { SAMPLE_REQUEST } from '../request/sample';
import type { RoleNeed } from '../../shared/types';
import type { TalentProfile } from './profile';
import { categorize } from './skills';
import { roleNeed } from '../../shared/ticket';
import { findLearners } from '../published/learners';
import NORTHBANK from '../../../docs/mock-requests/northbank-staffing-ticket.txt?raw';
import NRI from '../../../docs/mock-requests/nri-staffing-ticket.txt?raw';

/** The sample ticket's only role, with every question answered with its first option. */
function sampleTicket(): RoleNeed {
  const { ticket, questions } = parseRequest(SAMPLE_REQUEST);
  for (const q of questions) {
    if (q.field === 'role') ticket.roles[0].role = q.options[0];
    else ticket[q.field] = q.options[0];
  }
  return roleNeed(ticket, 0);
}

const person = (name: string): TalentProfile => {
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
    expect(reasons).toContainEqual({ kind: 'ok', text: 'Instrument cluster (expert)' });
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
    const top3 = rank(PEOPLE, sampleTicket())
      .slice(0, 3)
      .map((r) => r.person.title);
    expect(top3.every((t) => roleFamily(t) === 'design')).toBe(true);
  });
});

describe('growth and goals', () => {
  /** A fictional service design role in energy. */
  const serviceDesigner = (): RoleNeed => ({
    ...sampleTicket(),
    role: 'Service Designer',
    sen: 'Mid',
    domain: 'Energy',
    lang: 'English',
    must: ['Service design', 'User research'],
    nice: ['Workshops'],
  });

  it('sees a growth opportunity when someone is new to a skill but keen on it', () => {
    const lukas = score(person('Lukas Brandt'), serviceDesigner());
    expect(lukas.fit).toBe('growth');
    expect(lukas.skills.find((s) => s.skill === 'Service design')).toMatchObject({
      level: 0,
      interest: 3,
      verdict: 'grow',
    });
    expect(lukas.reasons).toContainEqual({ kind: 'gr', text: 'Wants to grow in Service design' });
  });

  it('puts the bench first for fit now, then the expert, and the keen learner first for growth', () => {
    const need = serviceDesigner();
    const names = (mode: 'fit' | 'growth') => rank(PEOPLE, need, mode).map((r) => r.person.name);
    expect(names('fit').slice(0, 2)).toEqual(['Tomás Ribeiro', 'Jonas Lehtinen']);
    expect(names('growth').indexOf('Lukas Brandt')).toBeLessThan(names('fit').indexOf('Lukas Brandt'));
  });

  it('only counts growth when it is switched on', () => {
    const lukas = score(person('Lukas Brandt'), serviceDesigner());
    expect(lukas.fitPct).toBeLessThan(lukas.pct);
    expect(lukas.pct).toBeLessThan(lukas.growthPct);
  });

  it('highlights the personal goals this role helps with, and says why', () => {
    const need = serviceDesigner();
    const lukas = score(person('Lukas Brandt'), need);
    expect(lukas.goals[0]).toMatchObject({ strength: 'strong', why: 'The role needs Service design.' });
    expect(lukas.goals.filter((g) => g.strength !== 'none')).toHaveLength(4);
    expect(matchGoal({ text: 'Mentor a junior designer', about: ['Mentoring'] }, need).strength).toBe('none');
  });

  it('lists past projects that share a skill or the domain', () => {
    const lukas = score(person('Lukas Brandt'), serviceDesigner());
    expect(lukas.relevantProjects.map((p) => p.name)).toEqual(['Field-service journey mapping']);
  });
});

describe('bench and priority', () => {
  it('says how long someone has been on the bench, or which project they are on until when', () => {
    expect(statusOf(person('Felix Huber'))).toEqual({ kind: 'bench', text: 'On the bench · 5 wks' });
    expect(statusOf(person('Mira Kowalski'))).toEqual({ kind: 'project', text: 'On Fleet app redesign until 3 Jan' });
  });

  it('puts people on the bench with matching skills first, then people who want to grow', () => {
    const ranked = rank(PEOPLE, sampleTicket());
    expect(ranked[0].person.name).toBe('Felix Huber');
    expect(ranked[0].result.priority).toBe(0);
    const priorities = ranked.map((r) => r.result.priority);
    expect([...priorities].sort()).toEqual(priorities);
    expect(ranked.filter((r) => r.result.priority === 1).map((r) => r.person.name)).toContain('Mira Kowalski');
  });

  it('does not count someone on the bench as a match without the skills', () => {
    const daniel = score(person('Daniel Okafor'), sampleTicket());
    expect(daniel.status.kind).toBe('bench');
    expect(daniel.priority).toBe(2);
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

describe('skill profile', () => {
  it('gives everyone a fuller profile, sorted into categories', () => {
    for (const p of PEOPLE) {
      expect(p.skills.length).toBeGreaterThanOrEqual(10);
      expect(categorize(p.skills).find((c) => c.category === 'Other')).toBeUndefined();
    }
  });
});

describe('learning opportunity', () => {
  // Multi-role tickets put most people on a shortlist; the published page still needs colleagues to offer.
  it('leaves colleagues who want to learn this work off the shortlists of every mock request', () => {
    for (const text of [SAMPLE_REQUEST, NORTHBANK, NRI]) {
      const { ticket } = parseRequest(text);
      const shortlists = ticket.roles.map((_, i) => rank(PEOPLE, roleNeed(ticket, i)).slice(0, 3));
      expect(findLearners(ticket, PEOPLE, shortlists).length).toBeGreaterThanOrEqual(2);
    }
  });
});
