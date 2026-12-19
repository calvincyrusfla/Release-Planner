// Team database settings. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at
// build time (Netlify environment variables) so everyone gets the same setup,
// or paste them on the Team & backup page (saved in this browser only).
const KEY = 'ag-crm-team-db';

export function readTeamConfig() {
  const env = import.meta.env || {};
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    return { url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY, source: 'build' };
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.url && saved?.key) return { ...saved, source: 'browser' };
  } catch {
    /* ignore */
  }
  return null;
}

export function saveTeamConfig(url, key) {
  localStorage.setItem(KEY, JSON.stringify({ url: url.trim().replace(/\/+$/, ''), key: key.trim() }));
}

export function clearTeamConfig() {
  localStorage.removeItem(KEY);
}

export function isValidSupabaseUrl(url) {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname);
  } catch {
    return false;
  }
}
