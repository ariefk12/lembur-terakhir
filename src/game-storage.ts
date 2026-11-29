import { IS_DEMO, DEMO_STORAGE_PREFIX } from './demo-config';

type WritableStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Apply a group of synchronous storage writes, restoring earlier values if one fails. */
export function updateStorage(storage: WritableStorage, values: Record<string, string | null>): void {
  const changes = Object.entries(values).map(([key, value]) => {
    const before = storage.getItem(key);
    const size = (text: string | null) => text === null ? 0 : key.length + text.length;
    return { key, value, before, delta: size(value) - size(before) };
  }).filter(change => change.value !== change.before);
  // Free space first so a replacement only needs capacity for its final contents.
  changes.sort((a, b) => a.delta - b.delta);
  const write = (key: string, value: string | null) => {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  };
  let applied = 0;
  try {
    for (const change of changes) {
      write(change.key, change.value);
      applied++;
    }
  } catch (error) {
    while (applied > 0) {
      const { key, before } = changes[--applied];
      write(key, before);
    }
    throw error;
  }
}

const scopedKeyReaders = new WeakMap<Storage, () => string[]>();

/** Snapshot the current keys in Storage order, including when a scope wraps another scope. */
export function storageKeys(storage: Storage): string[] {
  const scopedKeys = scopedKeyReaders.get(storage);
  if (scopedKeys) return scopedKeys();
  const keys: string[] = [];
  const length = storage.length;
  for (let i = 0; i < length; i++) {
    const key = storage.key(i);
    if (key !== null) keys.push(key);
  }
  return keys;
}

/** Resolve storage lazily so browsers that block it still reach existing catch handlers. */
export function createScopedStorage(resolve: () => Storage, prefix = ''): Storage {
  const keys = (): string[] => {
    const current = storageKeys(resolve());
    return prefix ? current.filter(key => key.startsWith(prefix)).map(key => key.slice(prefix.length)) : current;
  };
  const view: Storage = {
    get length() { return keys().length; },
    key(index: number) { return keys()[index] ?? null; },
    getItem(key: string) { return resolve().getItem(prefix + key); },
    setItem(key: string, value: string) { resolve().setItem(prefix + key, value); },
    removeItem(key: string) { resolve().removeItem(prefix + key); },
    clear() { keys().forEach(key => resolve().removeItem(prefix + key)); },
  };
  scopedKeyReaders.set(view, keys);
  return view;
}

export const gameStorage = createScopedStorage(() => window.localStorage,
  IS_DEMO ? DEMO_STORAGE_PREFIX : '');
