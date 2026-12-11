import Banner from './Banner.jsx';
import { ETHICS_POLICY_URL } from '../lib/ethics.js';

/** FR-14 warning; renders nothing when no phrases were found. */
export default function EthicsWarning({ phrases }) {
  if (!phrases || phrases.length === 0) return null;
  return (
    <Banner level="danger" title="Avoid paid streams and placements">
      <p>
        Found: {phrases.map((p) => `"${p}"`).join(', ')}. Services that guarantee streams, plays, followers or playlist
        placement break Spotify's rules: the music can be removed and you can be charged fees. Pitch editors and real
        curators instead.{' '}
        <a href={ETHICS_POLICY_URL} target="_blank" rel="noopener noreferrer">
          Spotify: third-party services that guarantee streams
          <span className="visually-hidden"> (opens in new tab)</span>
        </a>
      </p>
    </Banner>
  );
}
