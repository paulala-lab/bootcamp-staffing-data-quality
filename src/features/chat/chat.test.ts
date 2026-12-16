import { describe, expect, it, vi } from 'vitest';
import { twoRoleTicket } from '../../test/fixtures';
import { PEOPLE } from '../talent/people';
import { rank } from '../talent/match';
import { roleNeed } from '../../shared/ticket';
import { TOP_N, buildContext } from './context';
import { sendChat } from './api';

describe('buildContext', () => {
  it('describes the request on step 1', () => {
    const ctx = buildContext(1, null, [], 'We need a designer in Berlin');
    expect(ctx).toContain('Request');
    expect(ctx).toContain('designer in Berlin');
  });

  it('lists the ticket, each role and its top matches', () => {
    const ticket = twoRoleTicket();
    const rankings = ticket.roles.map((_, i) => rank(PEOPLE, roleNeed(ticket, i)));
    const ctx = buildContext(2, ticket, rankings);
    expect(ctx).toContain('### Ticket');
    expect(ctx).toContain('### Role 1');
    expect(ctx).toContain('### Role 2: Mid AI Engineer');
    expect(ctx).toContain(rankings[0][0].person.name);
    // Only the top N per role.
    const role1 = ctx.split('### Role 2')[0];
    expect(role1.match(/^\d+\. /gm)).toHaveLength(Math.min(TOP_N, rankings[0].length));
  });
});

describe('sendChat', () => {
  it('returns the reply', async () => {
    const f = vi.fn(async () => Response.json({ reply: 'Hello' })) as unknown as typeof fetch;
    await expect(sendChat([{ role: 'user', content: 'Hi' }], '', f)).resolves.toBe('Hello');
  });

  it('throws the server error message', async () => {
    const f = vi.fn(async () => Response.json({ error: 'Key missing' }, { status: 500 })) as unknown as typeof fetch;
    await expect(sendChat([{ role: 'user', content: 'Hi' }], '', f)).rejects.toThrow('Key missing');
  });

  it('explains a crashed backend without JSON', async () => {
    const f = vi.fn(async () => new Response('boom', { status: 500 })) as unknown as typeof fetch;
    await expect(sendChat([{ role: 'user', content: 'Hi' }], '', f)).rejects.toThrow(/Logs/);
  });
});
