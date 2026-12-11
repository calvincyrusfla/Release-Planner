const KIND = { warn: 'banner-warn', critical: 'banner-danger', danger: 'banner-danger', past: 'banner-info', ended: 'banner-info', info: 'banner-info' };
const TITLE = {
  warn: 'Short runway: under 6 weeks',
  critical: 'Very short runway: under 4 weeks',
  past: 'Post-release',
  ended: 'Plan window ended',
};

/** Generic banner; `level` picks the colour and default title. */
export default function Banner({ level = 'info', title, children, role }) {
  return (
    <div className={`banner ${KIND[level] || 'banner-info'}`} role={role}>
      <p className="banner-title">{title || TITLE[level] || 'Note'}</p>
      {children}
    </div>
  );
}

/** Runway banner from buildTimeline().runway; renders nothing when level is 'ok'. */
export function RunwayBanner({ runway }) {
  if (!runway || runway.level === 'ok' || !runway.message) return null;
  return (
    <Banner level={runway.level}>
      <p>{runway.message}</p>
    </Banner>
  );
}
