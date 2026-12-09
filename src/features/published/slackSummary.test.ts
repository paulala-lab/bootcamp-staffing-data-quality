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
