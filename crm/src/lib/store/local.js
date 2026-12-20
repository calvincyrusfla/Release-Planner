// Local backend: IndexedDB in this browser.
const DB_NAME = 'american-grime-crm';
const DB_VERSION = 2;
// lists: saved searches. outbox/cache: offline support for team mode.
const STORES = ['contacts', 'tours', 'media', 'lists'];
const ALL_STORES = [...STORES, 'outbox', 'cache'];

let dbPromise = null;
function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of ALL_STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

export function wrap(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function tx(store, mode, fn) {
  const db = await open();
  const t = db.transaction(store, mode);
  const result = await fn(t.objectStore(store));
  await new Promise((resolve, reject) => {
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
  return result;
}

export function createLocalBackend(notify) {
  const getAll = (store) => tx(store, 'readonly', (s) => wrap(s.getAll()));
  const get = (store, id) => tx(store, 'readonly', (s) => wrap(s.get(id)));
  const put = async (store, value) => {
    await tx(store, 'readwrite', (s) => wrap(s.put(value)));
    notify(store);
    return value;
  };

  let chain = Promise.resolve();
  return {
    mode: 'local',
    getAll,
    get,
    put,
    async putMany(store, values) {
      await tx(store, 'readwrite', async (s) => {
        for (const v of values) s.put(v);
      });
      notify(store);
    },
    async remove(store, id) {
      await tx(store, 'readwrite', (s) => wrap(s.delete(id)));
      notify(store);
    },
    // Serialised read-modify-write, so quick successive edits never overwrite each other.
    update(store, id, patch) {
      const run = chain.then(async () => {
        const cur = await get(store, id);
        if (!cur) return null;
        const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch), updatedAt: new Date().toISOString() };
        await put(store, next);
        return next;
      });
      chain = run.catch(() => {});
      return run;
    },
    async saveMediaBlob(meta, blob) {
      await put('media', { ...meta, blob });
    },
    async listMedia() {
      return (await getAll('media')).map(({ blob, ...meta }) => meta);
    },
    async getMediaBlob(id) {
      return (await get('media', id))?.blob || null;
    },
    async clearAll() {
      for (const s of STORES) await tx(s, 'readwrite', (st) => wrap(st.clear()));
      STORES.forEach(notify);
    },
  };
}
