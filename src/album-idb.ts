/**
 * Non-blocking IndexedDB photo mirror to protect captured album images from the 5 MiB localStorage quota cliff.
 * Strictly inert when IndexedDB is unavailable or when tests inject custom mock storage.
 */
const DB_NAME = 'lembur_terakhir_media_v1';
const STORE_NAME = 'photos';
const memoryMirror = new Map<string, string>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

export function getCachedIdbPhoto(id: string): string {
  return memoryMirror.get(id) ?? '';
}

export function mirrorPhotoToIdb(id: string, dataUrl: string): void {
  memoryMirror.set(id, dataUrl);
  void openMediaDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, id);
    } catch {
      // Ignore quota/private-mode IDB errors silently.
    }
  });
}

export function deletePhotoFromIdb(id: string): void {
  memoryMirror.delete(id);
  void openMediaDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
    } catch {
      // Ignore IDB errors silently.
    }
  });
}

export function hydrateIdbPhotoCache(): void {
  void openMediaDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
          memoryMirror.set(cursor.key, cursor.value);
        }
        cursor.continue();
      };
    } catch {
      // Ignore IDB errors silently.
    }
  });
}
