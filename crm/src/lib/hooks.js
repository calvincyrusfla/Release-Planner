import { useEffect, useState, useSyncExternalStore } from 'react';
import { getAll, get, subscribe } from './db.js';
import { loadGazetteer } from './geo.js';

export function useCollection(store) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => getAll(store).then((x) => alive && setItems(x));
    load();
    const off = subscribe((s) => s === store && load());
    return () => {
      alive = false;
      off();
    };
  }, [store]);
  return items;
}

export function useRecord(store, id) {
  const [rec, setRec] = useState(undefined);
  useEffect(() => {
    let alive = true;
    const load = () => get(store, id).then((x) => alive && setRec(x ?? null));
    load();
    const off = subscribe((s) => s === store && load());
    return () => {
      alive = false;
      off();
    };
  }, [store, id]);
  return rec;
}

// Object URL for a stored media blob; revoked on unmount.
export function useMediaUrl(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!id) return undefined;
    let u = null;
    let alive = true;
    get('media', id).then((m) => {
      if (alive && m?.blob) {
        u = URL.createObjectURL(m.blob);
        setUrl(u);
      }
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  return id ? url : null;
}

export function useGazetteer() {
  const [state, setState] = useState({ index: null, error: null });
  useEffect(() => {
    let alive = true;
    loadGazetteer()
      .then((index) => alive && setState({ index, error: null }))
      .catch((error) => alive && setState({ index: null, error }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

function hashSubscribe(cb) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}
export function useRoute() {
  const hash = useSyncExternalStore(hashSubscribe, () => window.location.hash);
  const path = hash.replace(/^#/, '') || '/';
  const [pathname, query = ''] = path.split('?');
  return { parts: pathname.split('/').filter(Boolean), query: new URLSearchParams(query) };
}

export function navigate(to) {
  window.location.hash = to;
}
