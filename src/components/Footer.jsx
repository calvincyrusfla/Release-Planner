import { REPO_URL } from '../lib/exporters.js';

export default function Footer() {
  return (
    <footer className="app-footer">
      <p>Runs in your browser. No accounts, no tracking. Rules and limits are sourced on the Resources page.</p>
      <nav aria-label="Footer">
        <a href="#/resources">Resources</a>{' '}
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
          Source on GitHub<span className="visually-hidden"> (opens in new tab)</span>
        </a>
      </nav>
    </footer>
  );
}
