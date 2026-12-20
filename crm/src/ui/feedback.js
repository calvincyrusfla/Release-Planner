// App-wide feedback: undo toasts and confirm dialogs (replacing window.confirm).
import { useSyncExternalStore } from 'react';

let toasts = [];
let dialog = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

let nextId = 1;
/**
 * Show a short message. With `undo`, it offers an Undo button; `onExpire` runs
 * if the toast closes without Undo (used to finish deferred deletes).
 */
export function toast(message, { undo, action, onExpire, duration = undo || action ? 7000 : 4000, tone = 'info' } = {}) {
  const id = nextId++;
  const t = { id, message, undo, action, onExpire, tone };
  toasts = [...toasts, t].slice(-4);
  emit();
  t.timer = setTimeout(() => closeToast(id, { expired: true }), duration);
  return id;
}

export function closeToast(id, { expired = false, undone = false } = {}) {
  const t = toasts.find((x) => x.id === id);
  if (!t) return;
  clearTimeout(t.timer);
  toasts = toasts.filter((x) => x.id !== id);
  emit();
  if (!undone && t.onExpire) Promise.resolve(t.onExpire()).catch(() => {});
  if (expired) return;
}

export async function undoToast(id) {
  const t = toasts.find((x) => x.id === id);
  if (!t) return;
  closeToast(id, { undone: true });
  await t.undo();
  toast('Undone');
}

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts);
}

/** In-app confirm. Resolves true/false. */
export function confirmDialog({ title, body = '', confirmLabel = 'OK', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    dialog = { title, body, confirmLabel, cancelLabel, danger, resolve };
    emit();
  });
}

export function closeDialog(result) {
  const d = dialog;
  dialog = null;
  emit();
  d?.resolve(result);
}

export function useDialog() {
  return useSyncExternalStore(subscribe, () => dialog);
}
