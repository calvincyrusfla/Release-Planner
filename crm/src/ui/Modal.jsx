import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal: traps Tab inside, closes on Escape or backdrop click,
 * and puts focus back where it was when it closes.
 */
export default function Modal({ label, labelledBy, onClose, children, className = '', initialFocus }) {
  const box = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    const el = box.current;
    const first = (initialFocus && el.querySelector(initialFocus)) || el.querySelector(FOCUSABLE) || el;
    first.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'Tab') {
        const items = [...el.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
        if (!items.length) return;
        const firstItem = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstItem) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          firstItem.focus();
        }
      }
    };
    el.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      el.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
      if (before && before.focus) before.focus();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
