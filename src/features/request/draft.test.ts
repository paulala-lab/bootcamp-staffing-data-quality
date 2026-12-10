import { describe, expect, it } from 'vitest';
import { clearDraft, loadDraft, saveDraft } from './draft';

const memoryStore = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

const brokenStore = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

describe('request draft', () => {
  it('saves, loads and clears', () => {
    const store = memoryStore();
    expect(loadDraft(store)).toBe('');
    expect(saveDraft('Senior UX, Munich', store)).toBe(true);
    expect(loadDraft(store)).toBe('Senior UX, Munich');
    clearDraft(store);
    expect(loadDraft(store)).toBe('');
  });

  it('forgets the draft when the text is empty', () => {
    const store = memoryStore();
    saveDraft('something', store);
    expect(saveDraft('   ', store)).toBe(false);
    expect(loadDraft(store)).toBe('');
  });

  it('keeps working when storage is blocked', () => {
    expect(saveDraft('text', brokenStore)).toBe(false);
    expect(loadDraft(brokenStore)).toBe('');
    expect(() => clearDraft(brokenStore)).not.toThrow();
  });
});
