import { describe, expect, it } from 'vitest';
import { headerLines, languagesShort } from './headerLines';
import { twoRoleTicket } from '../../test/fixtures';

const oneRole = () => {
  const t = twoRoleTicket();
  t.roles = [t.roles[0]];
  return t;
};

describe('headerLines', () => {
  it('puts the role in the title and location, seniority, languages and FTE below', () => {
    const t = { ...oneRole(), loc: 'Munich, hybrid', lang: 'English; German nice-to-have', alloc: '60%' };
    expect(headerLines(t)).toEqual({
      title: 'UX Designer',
      subtitle: 'Munich, hybrid · Senior · English, German (nice-to-have) · 60% FTE',
      client: 'Automotive OEM (confidential)',
    });
  });

  it('leaves out what is not filled', () => {
    const t = { ...oneRole(), loc: '', alloc: '' };
    t.roles = [{ ...t.roles[0], sen: '' }];
    expect(headerLines({ ...t, lang: 'English' }).subtitle).toBe('English');
    expect(headerLines({ ...t, lang: '' }).subtitle).toBe('');
  });

  it('joins several roles', () => {
    const t = twoRoleTicket();
    expect(headerLines(t).title).toBe('UX Designer + AI Engineer');
    expect(headerLines(t).subtitle).toContain('Senior + Mid');
  });

  it('names the first role and counts the rest when there are more than 2', () => {
    const t = twoRoleTicket();
    t.roles = [...t.roles, { ...t.roles[1], id: 'x3', role: 'Frontend Developer' }];
    expect(headerLines(t).title).toBe('UX Designer + 2 more roles');
    expect(headerLines(t).subtitle).not.toContain('Senior');
  });

  it('falls back when there is no role', () => {
    expect(headerLines({ ...twoRoleTicket(), roles: [] }).title).toBe('New ticket');
  });
});

describe('languagesShort', () => {
  it('reads well on one line', () => {
    expect(languagesShort('English and German')).toBe('English, German');
    expect(languagesShort('English; German and French nice-to-have')).toBe('English, German, French (nice-to-have)');
  });
});
