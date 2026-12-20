// Local calendar dates as 'YYYY-MM-DD' strings. Never new Date('YYYY-MM-DD'):
// that parses as UTC and can shift the day.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(s) {
  if (typeof s !== 'string' || !ISO.test(s)) return false;
  const d = parseISODate(s);
  return toISODate(d) === s;
}

export function parseISODate(s) {
  const m = ISO.exec(s);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(now = new Date()) {
  return toISODate(now);
}

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

// Whole calendar days from a to b (b - a). DST-safe because it works on UTC midnights.
export function daysBetween(a, b) {
  const pa = ISO.exec(a);
  const pb = ISO.exec(b);
  const ua = Date.UTC(+pa[1], +pa[2] - 1, +pa[3]);
  const ub = Date.UTC(+pb[1], +pb[2] - 1, +pb[3]);
  return Math.round((ub - ua) / 86400000);
}

export function formatDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
  const d = parseISODate(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-US', opts);
}

export function relativeDays(iso, today) {
  const n = daysBetween(today, iso);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n > 0) return `in ${n} days`;
  return `${-n} days overdue`;
}

// Same day next month, clamped to the month's last day (Jan 31 + 1 month = Feb 28/29).
export function addMonths(iso, n) {
  const m = ISO.exec(iso);
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1 + n;
  const target = new Date(y, mo, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(Number(m[3]), last));
  return toISODate(target);
}

export function agoText(iso, today) {
  const n = daysBetween(iso, today);
  if (n <= 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 14) return `${n} days ago`;
  if (n < 60) return `${Math.round(n / 7)} weeks ago`;
  return `${Math.round(n / 30)} months ago`;
}
