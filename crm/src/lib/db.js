// Storage facade. Local mode: IndexedDB in this browser. Team mode: the shared
// Supabase database, when one is configured (see store/config.js).
import { createLocalBackend } from './store/local.js';
import { readTeamConfig } from './store/config.js';

const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify(store) {
  for (const fn of listeners) fn(store);
}

const teamConfig = typeof window !== 'undefined' ? readTeamConfig() : null;
let backend = null;
let localBackend = null;

export function getLocalBackend() {
  if (!localBackend) localBackend = createLocalBackend(teamConfig ? () => {} : notify);
  return localBackend;
}

export async function initBackend() {
  if (backend) return backend;
  if (teamConfig) {
    const [{ createRemoteBackend }, { withOffline }] = await Promise.all([
      import('./store/remote.js'),
      import('./store/offline.js'),
    ]);
    backend = withOffline(createRemoteBackend(teamConfig, notify), notify);
  } else {
    backend = getLocalBackend();
  }
  return backend;
}

export const teamMode = !!teamConfig;
export const teamSource = teamConfig?.source || null;
export function getBackend() {
  if (!backend) throw new Error('Storage not initialised');
  return backend;
}

export const getAll = (store) => getBackend().getAll(store);
export const get = (store, id) => getBackend().get(store, id);
export const put = (store, value) => getBackend().put(store, value);
export const remove = (store, id) => getBackend().remove(store, id);
export const putMany = (store, values) => getBackend().putMany(store, values);
export const update = (store, id, patch) => getBackend().update(store, id, patch);
export const clearAll = () => getBackend().clearAll();

// ---- media ----
export async function saveMedia(blob, { name = '', kind } = {}) {
  const id = `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const mime = blob.type || 'application/octet-stream';
  const meta = { id, name, mime, kind: kind || (mime.startsWith('video/') ? 'video' : 'image'), size: blob.size };
  await getBackend().saveMediaBlob(meta, blob);
  return meta;
}

// Delete now, offer Undo; photos and videos are only removed once the Undo window passes.
export async function deleteContactWithUndo(contact, { toast, label }) {
  await remove('contacts', contact.id);
  toast(`Deleted ${label}`, {
    undo: () => put('contacts', contact),
    onExpire: async () => {
      const ids = new Set([...(contact.media || []).map((m) => m.id), contact.avatarId].filter(Boolean));
      for (const id of ids) await remove('media', id).catch(() => {});
    },
  });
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

export async function exportAll(source = getBackend()) {
  const [contacts, tours, media] = await Promise.all([source.getAll('contacts'), source.getAll('tours'), source.listMedia()]);
  const mediaOut = [];
  for (const m of media) {
    const blob = await source.getMediaBlob(m.id);
    if (blob) mediaOut.push({ ...m, dataUrl: await blobToDataUrl(blob) });
  }
  return { app: 'american-grime-crm', version: 1, exportedAt: new Date().toISOString(), contacts, tours, media: mediaOut };
}

export async function importAll(data, { replace = false, target = getBackend(), onProgress } = {}) {
  if (!data || data.app !== 'american-grime-crm') throw new Error('This file is not an American Grime CRM backup.');
  if (replace) await target.clearAll();
  const media = data.media || [];
  const total = media.length + (data.contacts || []).length + (data.tours || []).length;
  let done = 0;
  const tick = () => onProgress?.(++done, total);
  for (const m of media) {
    const blob = await (await fetch(m.dataUrl)).blob();
    const { dataUrl, blob: _b, ...meta } = m;
    await target.saveMediaBlob(meta, blob);
    tick();
  }
  for (const c of data.contacts || []) {
    await target.put('contacts', c);
    tick();
  }
  for (const t of data.tours || []) {
    await target.put('tours', t);
    tick();
  }
  return { contacts: (data.contacts || []).length, tours: (data.tours || []).length, media: media.length };
}

// Copy everything saved in this browser (local mode) into the team database.
export async function copyLocalToTeam(onProgress) {
  const data = await exportAll(getLocalBackend());
  return importAll(data, { target: getBackend(), onProgress });
}

export async function localDataSummary() {
  const local = getLocalBackend();
  const [contacts, tours] = await Promise.all([local.getAll('contacts'), local.getAll('tours')]);
  return { contacts: contacts.length, tours: tours.length };
}
