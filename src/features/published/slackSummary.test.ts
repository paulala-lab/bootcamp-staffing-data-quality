import { describe, expect, it } from 'vitest';
import { slackSummary } from './slackSummary';
import { rank } from '../talent/match';
import { PEOPLE } from '../talent/people';
import { roleNeed } from '../../shared/ticket';
import { twoRoleTicket } from '../../test/fixtures';

describe('slackSummary', () => {
  it('lists every role with its own shortlist', () => {
    const t = twoRoleTicket();
    const shortlists = t.roles.map((_, i) => rank(PEOPLE, roleNeed(t, i)).slice(0, 2));
    const text = slackSummary(t, shortlists);
    expect(text).toContain('1. UX Designer, senior');
    expect(text).toContain('2. AI Engineer, mid\n* Prototyping');
    expect(text.match(/AI shortlist:/g)).toHaveLength(2);
  });
});

describe('slackSummary options', () => {
  const t = twoRoleTicket();
  const shortlists = t.roles.map((_, i) => rank(PEOPLE, roleNeed(t, i)).slice(0, 2));
  const plain = slackSummary(t, shortlists);

  it('is unchanged without options', () => {
    expect(slackSummary(t, shortlists, {})).toBe(plain);
  });

  it('adds the learning line only when asked', () => {
    expect(plain).not.toContain('Learning opportunity');
    expect(slackSummary(t, shortlists, { learning: true })).toContain('Learning opportunity');
  });

  it('wraps the post in an opener and a P.S. for the smile', () => {
    const text = slackSummary(t, shortlists, { smile: true });
    expect(text.startsWith(':tada:')).toBe(true);
    expect(text.endsWith('bragging rights.')).toBe(true);
    expect(text).toContain(plain);
  });
});
