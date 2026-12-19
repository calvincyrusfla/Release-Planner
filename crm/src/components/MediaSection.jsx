import { useRef, useState } from 'react';
import { saveMedia, remove } from '../lib/db.js';
import { useMediaUrl } from '../lib/hooks.js';
import { downscaleImage, formatBytes } from '../lib/images.js';

const VIDEO_WARN = 150 * 1024 * 1024;

// Photos and videos. Controlled: media list + onChange; avatarId + onAvatar.
export default function MediaSection({ media = [], onChange, avatarId, onAvatar }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(null);

  const addFiles = async (files) => {
    setBusy(true);
    try {
      const added = [];
      for (const file of files) {
        if (file.type.startsWith('video/') && file.size > VIDEO_WARN) {
          if (!window.confirm(`${file.name} is ${formatBytes(file.size)}. Large videos fill up browser storage fast. Add it anyway?`)) continue;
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
    if (!window.confirm(`Delete ${m.name || 'this file'}?`)) return;
    onChange(media.filter((x) => x.id !== m.id));
    if (avatarId === m.id) onAvatar?.(null);
    await remove('media', m.id);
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
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={m.name || 'Media'} onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="btn lightbox-close" onClick={onClose} autoFocus>Close</button>
        {url && (m.kind === 'video' ? <video src={url} controls autoPlay /> : <img src={url} alt={m.name || ''} />)}
        {url && <a className="small" href={url} download={m.name || 'file'}>Download</a>}
      </div>
    </div>
  );
}
