import { describe, expect, it } from 'vitest';
import { formatLanguages, parseLanguages } from './languages';

describe('languages', () => {
  it('reads the formats the parser writes', () => {
    expect(parseLanguages('English; German nice-to-have')).toEqual([
      { name: 'English', mandatory: true },
      { name: 'German', mandatory: false },
    ]);
    expect(parseLanguages('English and German')).toEqual([
      { name: 'English', mandatory: true },
      { name: 'German', mandatory: true },
    ]);
    expect(parseLanguages('')).toEqual([]);
  });

  it('writes text that talent matching still understands', () => {
    const t = formatLanguages([
      { name: 'English', mandatory: true },
      { name: 'Finnish', mandatory: true },
      { name: 'German', mandatory: true },
    ]);
    expect(t).toBe('English and Finnish and German');
    expect(t).toMatch(/and german/i);
    expect(
      formatLanguages([
        { name: 'English', mandatory: true },
        { name: 'German', mandatory: false },
      ]),
    ).toBe('English; German nice-to-have');
    expect(formatLanguages([{ name: 'German', mandatory: false }])).toBe('German nice-to-have');
  });

  it('round-trips', () => {
    for (const text of ['English', 'English and German', 'English; German and French nice-to-have']) {
      expect(formatLanguages(parseLanguages(text))).toBe(text);
    }
  });
});
