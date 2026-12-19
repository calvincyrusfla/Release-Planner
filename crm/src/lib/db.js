// IndexedDB storage: contacts, tours and media blobs (photos, videos, card scans).
// Everything stays in this browser; use Backup to move data between devices.

const DB_NAME = 'american-grime-crm';
const DB_VERSION = 1;
const STORES = ['contacts', 'tours', 'media'];

let dbPromise = null;

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function wrap(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(store, mode, fn) {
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

const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function changed(store) {
  for (const fn of listeners) fn(store);
}

export const getAll = (store) => tx(store, 'readonly', (s) => wrap(s.getAll()));
export const get = (store, id) => tx(store, 'readonly', (s) => wrap(s.get(id)));

export async function put(store, value) {
  await tx(store, 'readwrite', (s) => wrap(s.put(value)));
  changed(store);
  return value;
}

export async function remove(store, id) {
  await tx(store, 'readwrite', (s) => wrap(s.delete(id)));
  changed(store);
}

export async function clearAll() {
  for (const s of STORES) await tx(s, 'readwrite', (st) => wrap(st.clear()));
  STORES.forEach(changed);
}

// ---- media ----
export async function saveMedia(blob, { name = '', kind } = {}) {
  const id = `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const mime = blob.type || 'application/octet-stream';
  const record = { id, blob, mime, name, kind: kind || (mime.startsWith('video/') ? 'video' : 'image'), size: blob.size };
  await put('media', record);
  return { id, kind: record.kind, name, mime, size: blob.size };
}

export async function deleteContact(contact) {
  for (const m of contact.media || []) await remove('media', m.id);
  if (contact.avatarId && !(contact.media || []).some((m) => m.id === contact.avatarId)) {
    await remove('media', contact.avatarId);
  }
  await remove('contacts', contact.id);
}

// ---- backup ----
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function exportAll() {
  const [contacts, tours, media] = await Promise.all(STORES.map(getAll));
  const mediaOut = [];
  for (const m of media) mediaOut.push({ ...m, blob: undefined, dataUrl: await blobToDataUrl(m.blob) });
  return { app: 'american-grime-crm', version: 1, exportedAt: new Date().toISOString(), contacts, tours, media: mediaOut };
}

export async function importAll(data, { replace = false } = {}) {
  if (!data || data.app !== 'american-grime-crm') throw new Error('This file is not an American Grime CRM backup.');
  if (replace) await clearAll();
  for (const m of data.media || []) {
    const blob = await (await fetch(m.dataUrl)).blob();
    const { dataUrl, ...rest } = m;
    await tx('media', 'readwrite', (s) => wrap(s.put({ ...rest, blob })));
  }
  for (const c of data.contacts || []) await tx('contacts', 'readwrite', (s) => wrap(s.put(c)));
  for (const t of data.tours || []) await tx('tours', 'readwrite', (s) => wrap(s.put(t)));
  STORES.forEach(changed);
  return { contacts: (data.contacts || []).length, tours: (data.tours || []).length, media: (data.media || []).length };
}

// Serialised read-modify-write, so quick successive edits never overwrite each other.
let chain = Promise.resolve();
export function update(store, id, patch) {
  const run = chain.then(async () => {
    const cur = await get(store, id);
    if (!cur) return null;
    const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch), updatedAt: new Date().toISOString() };
    await put(store, next);
    return next;
  });
  chain = run.catch(() => {});
  return run;
}
