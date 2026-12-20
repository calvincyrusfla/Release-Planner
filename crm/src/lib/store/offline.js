// Offline layer for team mode. Reads fall back to the last copy saved on this
// device; writes made without a connection wait in an outbox and are replayed,
// merged with teammates' changes, when the connection comes back.
import { tx, wrap } from './local.js';
import { merge3 } from '../merge3.js';

const isNetworkError = (err) =>
  (typeof navigator !== 'undefined' && navigator.onLine === false) ||
  /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(String(err?.message || err));

// Run a network call, but give up fast when the device is offline or the call stalls,
// so the change goes to the outbox instead of hanging.
class Offline extends Error { constructor() { super('Failed to fetch (offline)'); } }
function attempt(fn, ms = 12000) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.reject(new Offline());
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Offline()), ms);
    Promise.resolve().then(fn).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const cacheGet = async (key) => (await tx('cache', 'readonly', (s) => wrap(s.get(key))))?.value;
const cacheSet = (key, value) => tx('cache', 'readwrite', (s) => wrap(s.put({ id: key, value })));
const outboxAll = async () => (await tx('outbox', 'readonly', (s) => wrap(s.getAll()))).sort((a, b) => a.seq - b.seq);
const outboxAdd = (op) => tx('outbox', 'readwrite', (s) => wrap(s.put(op)));
const outboxDel = (id) => tx('outbox', 'readwrite', (s) => wrap(s.delete(id)));

let seq = Date.now();
const listeners = new Set();
let pendingCount = 0;
export function onSyncState(fn) { listeners.add(fn); fn(pendingCount); return () => listeners.delete(fn); }
const announce = async () => { pendingCount = (await outboxAll()).length; listeners.forEach((fn) => fn(pendingCount)); };

export function withOffline(remote, notify) {
  // Apply queued ops to a cached collection so the UI shows them while offline.
  async function overlay(store, items) {
    const ops = (await outboxAll()).filter((o) => o.store === store);
    const map = new Map(items.map((x) => [x.id, x]));
    for (const o of ops) {
      if (o.op === 'remove') map.delete(o.key);
      else if (o.value) map.set(o.key, o.value);
    }
    return [...map.values()];
  }

  async function queue(op) {
    await outboxAdd({ id: `o${++seq}`, seq, ...op });
    await announce();
    notify(op.store);
  }

  const api = {
    ...remote,
    async getAll(store) {
      try {
        const items = await attempt(() => remote.getAll(store));
        cacheSet(`all:${store}`, store === 'media' ? items : items).catch(() => {});
        return overlay(store, items);
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        return overlay(store, (await cacheGet(`all:${store}`)) || []);
      }
    },
    async get(store, id) {
      const queued = (await outboxAll()).filter((o) => o.store === store && o.key === id).pop();
      if (queued) return queued.op === 'remove' ? null : queued.value;
      try {
        const item = await attempt(() => remote.get(store, id));
        // Keep this record on the device too: a contact opened straight from a link
        // never loads the full list, and offline edits need a copy to build on.
        if (item && store !== 'media') cacheSet(`one:${store}:${id}`, item).catch(() => {});
        return item;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        const all = (await cacheGet(`all:${store}`)) || [];
        const fromList = all.find((x) => x.id === id);
        const own = await cacheGet(`one:${store}:${id}`);
        // whichever saved copy is newer
        if (fromList && own) return (own.updatedAt || '') > (fromList.updatedAt || '') ? own : fromList;
        return fromList || own || null;
      }
    },
    async put(store, value) {
      try { return await attempt(() => remote.put(store, value)); } catch (err) {
        if (!isNetworkError(err)) throw err;
        await queue({ op: 'put', store, key: value.id, value });
        return value;
      }
    },
    async putMany(store, values) {
      try { return await attempt(() => remote.putMany(store, values), 180000); } catch (err) {
        if (!isNetworkError(err)) throw err;
        for (const v of values) await queue({ op: 'put', store, key: v.id, value: v });
      }
    },
    async remove(store, id) {
      try { return await attempt(() => remote.remove(store, id)); } catch (err) {
        if (!isNetworkError(err)) throw err;
        await queue({ op: 'remove', store, key: id });
      }
    },
    async update(store, id, patch) {
      try { return await attempt(() => remote.update(store, id, patch)); } catch (err) {
        if (!isNetworkError(err)) throw err;
        const cur = await api.get(store, id);
        // No saved copy to build on: say so rather than dropping the change quietly.
        if (!cur) throw new Error("You're offline and this record isn't saved on this device yet. Try again when you're back online.");
        const queuedBase = (await outboxAll()).find((o) => o.store === store && o.key === id && o.base)?.base;
        const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch), updatedAt: new Date().toISOString() };
        await queue({ op: 'update', store, key: id, base: queuedBase || cur, value: next });
        return next;
      }
    },
    async saveMediaBlob(meta, blob) {
      try { return await attempt(() => remote.saveMediaBlob(meta, blob), 600000); } catch (err) {
        if (!isNetworkError(err)) throw err;
        await queue({ op: 'media', store: 'media', key: meta.id, value: meta, blob });
      }
    },
    async getMediaBlob(id) {
      const q = (await outboxAll()).find((o) => o.op === 'media' && o.key === id);
      return q ? q.blob : attempt(() => remote.getMediaBlob(id)).catch(() => null);
    },
    pendingChanges: async () => (await outboxAll()).length,
    sync,
  };

  let syncing = null;
  async function sync() {
    if (syncing) return syncing;
    syncing = (async () => {
      for (const o of await outboxAll()) {
        try {
          if (o.op === 'put') await remote.put(o.store, o.value);
          else if (o.op === 'remove') await remote.remove(o.store, o.key);
          else if (o.op === 'media') await remote.saveMediaBlob(o.value, o.blob);
          else if (o.op === 'update') {
            const done = await remote.update(o.store, o.key, (theirs) => merge3(o.base, o.value, theirs));
            if (!done) await remote.put(o.store, o.value); // deleted remotely while offline: keep my copy
          }
          await outboxDel(o.id);
        } catch (err) {
          if (isNetworkError(err)) break; // still offline; try later
          console.error('Dropping a change that could not be synced', o, err);
          await outboxDel(o.id);
        }
      }
      await announce();
      ['contacts', 'tours', 'media', 'lists'].forEach(notify);
    })().finally(() => { syncing = null; });
    return syncing;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => sync());
    setTimeout(() => { announce(); if (navigator.onLine) sync(); }, 1500);
  }
  return api;
}
