// Team backend: Supabase (Postgres + Storage + Realtime).
// Contacts and tours are stored as JSON documents; photos and videos go to the
// private "media" bucket. Row-level security lets only team members in.
import { createClient } from '@supabase/supabase-js';

const RECORD_STORES = ['contacts', 'tours', 'lists'];
const PAGE = 1000;

export function createRemoteBackend({ url, key }, notify) {
  const sb = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'ag-crm-auth' },
  });
  const blobCache = new Map();

  const check = ({ data, error }) => {
    if (error) throw new Error(error.message || String(error));
    return data;
  };

  async function selectAll(table, columns) {
    const out = [];
    for (let from = 0; ; from += PAGE) {
      const rows = check(await sb.from(table).select(columns).order('id').range(from, from + PAGE - 1));
      out.push(...rows);
      if (rows.length < PAGE) return out;
    }
  }

  async function getMediaBlob(id) {
    if (blobCache.has(id)) return blobCache.get(id);
    const { data, error } = await sb.storage.from('media').download(id);
    if (error) return null;
    blobCache.set(id, data);
    return data;
  }

  let channel = null;
  function startRealtime() {
    if (channel) return;
    channel = sb.channel('crm-changes');
    for (const table of ['contacts', 'tours', 'media', 'lists']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => notify(table));
    }
    channel.subscribe();
  }
  function stopRealtime() {
    if (channel) sb.removeChannel(channel);
    channel = null;
  }

  return {
    mode: 'team',
    client: sb,
    startRealtime,
    stopRealtime,

    async getAll(store) {
      if (store === 'media') return this.listMedia();
      return (await selectAll(store, 'data')).map((r) => r.data);
    },

    async get(store, id) {
      if (store === 'media') {
        const meta = check(await sb.from('media').select('*').eq('id', id).maybeSingle());
        if (!meta) return null;
        const blob = await getMediaBlob(id);
        return blob ? { ...meta, blob } : null;
      }
      const row = check(await sb.from(store).select('data').eq('id', id).maybeSingle());
      return row ? row.data : null;
    },

    async put(store, value) {
      if (!RECORD_STORES.includes(store)) throw new Error(`put(${store}) is not supported`);
      check(await sb.from(store).upsert({ id: value.id, data: value }));
      notify(store);
      return value;
    },

    async putMany(store, values) {
      for (let i = 0; i < values.length; i += 200) {
        check(await sb.from(store).upsert(values.slice(i, i + 200).map((v) => ({ id: v.id, data: v }))));
      }
      notify(store);
    },

    async remove(store, id) {
      if (store === 'media') {
        await sb.storage.from('media').remove([id]);
        blobCache.delete(id);
      }
      check(await sb.from(store).delete().eq('id', id));
      notify(store);
    },

    // Read-modify-write with an optimistic check on updated_at, so two people
    // adding notes to the same contact at the same time both keep their note.
    async update(store, id, patch) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const row = check(await sb.from(store).select('data, updated_at').eq('id', id).maybeSingle());
        if (!row) return null;
        const cur = row.data;
        const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch), updatedAt: new Date().toISOString() };
        const updated = check(
          await sb.from(store).update({ data: next }).eq('id', id).eq('updated_at', row.updated_at).select('id'),
        );
        if (updated.length) {
          notify(store);
          return next;
        }
      }
      throw new Error('Someone else is editing this right now. Try again.');
    },

    async saveMediaBlob(meta, blob) {
      const { error } = await sb.storage.from('media').upload(meta.id, blob, { contentType: meta.mime, upsert: true });
      if (error) {
        const tooBig = /maximum allowed size|exceeded|too large|413/i.test(error.message || '');
        throw new Error(tooBig ? `${meta.name || 'File'} is larger than your Supabase upload limit.` : error.message);
      }
      check(await sb.from('media').upsert({ id: meta.id, name: meta.name, mime: meta.mime, kind: meta.kind, size: meta.size }));
      blobCache.set(meta.id, blob);
      notify('media');
    },

    listMedia() {
      return selectAll('media', 'id, name, mime, kind, size');
    },

    getMediaBlob,

    async clearAll() {
      throw new Error('Clearing the team database is not allowed from the app.');
    },
  };
}
