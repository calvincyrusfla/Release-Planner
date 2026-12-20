import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import TeamGate from './components/TeamGate.jsx';
import { initBackend } from './lib/db.js';
import './styles/app.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

// High-contrast mode for dark rooms (set on the Team & backup page).
if (localStorage.getItem('gb-contrast') === 'high') document.documentElement.dataset.contrast = 'high';

const root = createRoot(document.getElementById('root'));

initBackend()
  .then((backend) => {
    root.render(
      <StrictMode>
        {backend.mode === 'team' ? (
          <TeamGate backend={backend}>
            <App />
          </TeamGate>
        ) : (
          <App />
        )}
      </StrictMode>,
    );
  })
  .catch((err) => {
    root.render(
      <main className="gate">
        <h1>Couldn't start</h1>
        <p>{String(err?.message || err)}</p>
      </main>,
    );
  });
