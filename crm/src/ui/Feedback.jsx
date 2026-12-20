import { useId } from 'react';
import { useToasts, closeToast, undoToast, useDialog, closeDialog } from './feedback.js';
import Modal from './Modal.jsx';

export function Toaster() {
  const toasts = useToasts();
  return (
    <div className="toaster" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <span>{t.message}</span>
          {t.undo && (
            <button type="button" className="toast-undo" onClick={() => undoToast(t.id)}>Undo</button>
          )}
          {t.action && (
            <button type="button" className="toast-undo" onClick={() => { closeToast(t.id); t.action.run(); }}>{t.action.label}</button>
          )}
          <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => closeToast(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

export function DialogHost() {
  const d = useDialog();
  const titleId = useId();
  if (!d) return null;
  return (
    <Modal labelledBy={titleId} onClose={() => closeDialog(false)} className="modal-sm" initialFocus=".dialog-confirm">
      <h2 id={titleId}>{d.title}</h2>
      {d.body && <p className="muted">{d.body}</p>}
      <div className="row end">
        <button type="button" className="btn" onClick={() => closeDialog(false)}>{d.cancelLabel}</button>
        <button type="button" className={`btn dialog-confirm ${d.danger ? 'btn-danger-solid' : 'btn-primary'}`} onClick={() => closeDialog(true)}>
          {d.confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
