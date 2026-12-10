/**
 * Keeps the request text in this browser only, so a reload doesn't lose it.
 * Nothing is sent anywhere. Storage can be blocked (private windows), so every call is guarded.
 */

const KEY = 'staffing-desk:request-draft';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const browserStore = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function loadDraft(store = browserStore()): string {
  try {
    return store?.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

/** Saves the text, or forgets the draft when there is nothing worth keeping. Returns whether it was saved. */
export function saveDraft(text: string, store = browserStore()): boolean {
  try {
    if (!store) return false;
    if (!text.trim()) {
      store.removeItem(KEY);
      return false;
    }
    store.setItem(KEY, text);
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(store = browserStore()): void {
  try {
    store?.removeItem(KEY);
  } catch {
    /* storage blocked: nothing to clear */
  }
}
