import { useEffect, useRef, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { laplacianVariance, toGray, frameDiff, SHARP_ENOUGH, STEADY_ENOUGH } from '../lib/sharpness.js';
import { haptic } from '../ui/haptics.js';

const CARD_RATIO = 1.75; // 3.5 × 2 in business card
const STEADY_FRAMES = 3;

// Camera view with a card-shaped guide. It takes the photo by itself once the
// card is sharp and the phone is steady; the shutter button works any time.
export default function LiveScanner({ onCapture, onClose }) {
  const video = useRef(null);
  const [status, setStatus] = useState('starting'); // starting | live | denied
  const [hint, setHint] = useState('Fit the card inside the frame');
  const [progress, setProgress] = useState(0);
  const taken = useRef(false);

  const guide = useRef(null);
  // The guide's box, in camera pixels. The video is shown with object-fit: cover,
  // so map the on-screen box back through that crop.
  const frameRect = () => {
    const v = video.current;
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const g = guide.current?.getBoundingClientRect();
    const el = v.getBoundingClientRect();
    if (!g || !el.width) {
      const w = vw * 0.86;
      return { x: (vw - w) / 2, y: (vh - w / CARD_RATIO) / 2, w, h: w / CARD_RATIO };
    }
    const scale = Math.max(el.width / vw, el.height / vh);
    const ox = (el.width - vw * scale) / 2;
    const oy = (el.height - vh * scale) / 2;
    const x = Math.max(0, (g.left - el.left - ox) / scale);
    const y = Math.max(0, (g.top - el.top - oy) / scale);
    return { x, y, w: Math.min(vw - x, g.width / scale), h: Math.min(vh - y, g.height / scale) };
  };

  const capture = () => {
    if (taken.current || !video.current?.videoWidth) return;
    taken.current = true;
    const r = frameRect();
    const pad = 0.06; // keep a little margin round the card
    const sx = Math.max(0, r.x - r.w * pad), sy = Math.max(0, r.y - r.h * pad);
    const sw = Math.min(video.current.videoWidth - sx, r.w * (1 + 2 * pad)), sh = Math.min(video.current.videoHeight - sy, r.h * (1 + 2 * pad));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    canvas.getContext('2d').drawImage(video.current, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    haptic([10, 40, 10]);
    canvas.toBlob((blob) => blob && onCapture(new File([blob], 'card.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92);
  };

  useEffect(() => {
    let stream = null;
    let timer = null;
    let alive = true;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (!alive) return;
        video.current.srcObject = stream;
        await video.current.play();
        setStatus('live');
        const small = document.createElement('canvas');
        const ctx = small.getContext('2d', { willReadFrequently: true });
        let prev = null;
        let steady = 0;
        timer = setInterval(() => {
          const v = video.current;
          if (!v?.videoWidth || taken.current) return;
          const r = frameRect();
          small.width = 220;
          small.height = Math.round(220 / CARD_RATIO);
          ctx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, small.width, small.height);
          const gray = toGray(ctx.getImageData(0, 0, small.width, small.height).data, small.width, small.height);
          const sharp = laplacianVariance(gray, small.width, small.height);
          const moving = frameDiff(gray, prev) > STEADY_ENOUGH;
          prev = gray;
          if (sharp < SHARP_ENOUGH) { steady = 0; setHint('Move closer, or find more light'); }
          else if (moving) { steady = 0; setHint('Hold steady…'); }
          else { steady++; setHint('Hold it there…'); }
          setProgress(steady / STEADY_FRAMES);
          if (steady >= STEADY_FRAMES) capture();
        }, 250);
      } catch {
        if (alive) setStatus('denied');
      }
    })();
    return () => {
      alive = false;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal label="Scan a business card" onClose={onClose} className="scanner-modal">
      <div className="scanner-view">
        <video ref={video} playsInline muted aria-hidden="true" />
        {status === 'live' && (
          <div ref={guide} className="scan-guide" style={{ '--p': progress }} aria-hidden="true">
            <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
          </div>
        )}
        <p className="scan-hint" role="status">
          {status === 'starting' ? 'Opening the camera…' : status === 'denied' ? 'Camera not available. Take or choose a photo instead.' : hint}
        </p>
      </div>
      <div className="scanner-controls">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        {status === 'live' ? (
          <button type="button" className="shutter" onClick={capture} aria-label="Take photo now" />
        ) : (
          <label className="btn btn-primary">
            Take or choose photo
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => e.target.files[0] && onCapture(e.target.files[0])} />
          </label>
        )}
        <label className="btn">
          Photos
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files[0] && onCapture(e.target.files[0])} />
        </label>
      </div>
    </Modal>
  );
}
