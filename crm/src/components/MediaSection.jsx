import { useRef, useState } from 'react';
import { saveMedia, remove } from '../lib/db.js';
import { useMediaUrl } from '../lib/hooks.js';
import { downscaleImage, formatBytes } from '../lib/images.js';
import { toast, confirmDialog } from '../ui/feedback.js';
import Modal from '../ui/Modal.jsx';

const VIDEO_WARN = 150 * 1024 * 1024;

// Photos and videos. Controlled: media list + onChange; avatarId + onAvatar.
export default function MediaSection({ media = [], onChange, avatarId, onAvatar, onRestore }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(null);

  const addFiles = async (files) => {
    setBusy(true);
    try {
      const added = [];
      for (const file of files) {
        if (file.type.startsWith('video/') && file.size > VIDEO_WARN) {
          const ok = await confirmDialog({
            title: `Add a ${formatBytes(file.size)} video?`,
            body: `${file.name} is large. Big videos fill up storage fast; a YouTube or Drive link in the contact's Links is often better.`,
            confirmLabel: 'Add it anyway',
          });
          if (!ok) continue;
        }
        const blob = file.type.startsWith('image/') ? await downscaleImage(file) : file;
        added.push(await saveMedia(blob, { name: file.name }));
      }
      if (added.length) {
        onChange([...media, ...added]);
        if (!avatarId) {
          const firstImage = added.find((m) => m.kind === 'image');
          if (firstImage) onAvatar?.(firstImage.id);
        }
      }
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const del = async (m) => {
    const wasAvatar = avatarId === m.id;
    onChange(media.filter((x) => x.id !== m.id));
    if (wasAvatar) onAvatar?.(null);
    toast(`Deleted ${m.kind === 'video' ? 'video' : 'photo'}`, {
      undo: () => {
        (onRestore || ((x) => onChange([...media.filter((y) => y.id !== x.id), x])))(m);
        if (wasAvatar) onAvatar?.(m.id);
      },
      onExpire: () => remove('media', m.id),
    });
  };

  return (
    <div className="media">
      <div className="row wrap">
        <button type="button" className="btn" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Saving…' : 'Add photos or videos'}
        </button>
        <span className="small muted">Stored in this browser. Videos can also be added as links.</span>
        <input
          ref={input}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(e) => addFiles([...e.target.files])}
        />
      </div>
      {media.length > 0 && (
        <ul className="media-grid">
          {media.map((m) => (
            <li key={m.id}>
              <MediaThumb m={m} onOpen={() => setViewing(m)} />
              <div className="media-actions">
                {m.kind === 'image' && onAvatar && (
                  avatarId === m.id ? (
                    <span className="small ok">Profile photo</span>
                  ) : (
                    <button type="button" className="link-btn small" onClick={() => onAvatar(m.id)}>Make profile photo</button>
                  )
                )}
                <button type="button" className="link-btn small danger" onClick={() => del(m)} aria-label={`Delete ${m.name || 'file'}`}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {viewing && <Lightbox m={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

function MediaThumb({ m, onOpen }) {
  const url = useMediaUrl(m.id);
  return (
    <button type="button" className="media-thumb" onClick={onOpen} aria-label={`Open ${m.name || m.kind}`}>
      {!url ? (
        <span className="muted small">…</span>
      ) : m.kind === 'video' ? (
        <>
          <video src={url} muted preload="metadata" />
          <span className="play" aria-hidden="true">▶</span>
        </>
      ) : (
        <img src={url} alt={m.name || ''} />
      )}
    </button>
  );
}

function Lightbox({ m, onClose }) {
  const url = useMediaUrl(m.id);
  return (
    <Modal label={m.name || (m.kind === 'video' ? 'Video' : 'Photo')} onClose={onClose} className="modal-media">
      <div className="lightbox-inner">
        <button type="button" className="btn lightbox-close" onClick={onClose}>Close</button>
        {url && (m.kind === 'video' ? <video src={url} controls autoPlay /> : <img src={url} alt={m.name || ''} />)}
        {url && <a className="small" href={url} download={m.name || 'file'}>Download</a>}
      </div>
    </Modal>
  );
}
