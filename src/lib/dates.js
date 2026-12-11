// Pure date helpers for local calendar dates 'YYYY-MM-DD'.
// Never parse with new Date('YYYY-MM-DD') (that is UTC midnight). Day arithmetic uses
// setDate on a local date, and differences use Date.UTC, so DST and time zones cannot leak in.

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n, w = 2) => String(n).padStart(w, '0');

/** Split an ISO date into numbers, or null when it is not a real calendar date. */
function parts(s) {
  if (typeof s !== 'string') return null;
  const m = ISO_RE.exec(s);
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  if (mo < 1 || mo > 12 || d < 1) return null;
  // Day count of the month via UTC (no local-time influence).
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  if (d > dim) return null;
  return { y, mo, d };
}

function req(iso) {
  const p = parts(iso);
  if (!p) throw new RangeError(`Invalid ISO date: ${iso}`);
  return p;
}

/** Local Date at midnight for an ISO date (for display/weekday only). */
export function parseLocalDate(iso) {
  const p = parts(iso);
  if (!p) return null;
  const dt = new Date(p.y, p.mo - 1, p.d);
  dt.setFullYear(p.y); // years 0-99
  return dt;
}

/** Local 'YYYY-MM-DD' of a Date (never toISOString, which is UTC). */
export function formatISO(dt) {
  return `${pad(dt.getFullYear(), 4)}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function isValidISODate(s) {
  return parts(s) !== null;
}

export function addDays(iso, n) {
  const { y, mo, d } = req(iso);
  // Use UTC arithmetic on a pure calendar date: no DST in UTC.
  const dt = new Date(Date.UTC(y, mo - 1, d));
  dt.setUTCFullYear(y);
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(n));
  return `${pad(dt.getUTCFullYear(), 4)}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Whole calendar days from `fromIso` to `toIso` (to - from). */
export function diffDays(fromIso, toIso) {
  const a = req(fromIso);
  const b = req(toIso);
  const ua = new Date(Date.UTC(a.y, a.mo - 1, a.d));
  ua.setUTCFullYear(a.y);
  const ub = new Date(Date.UTC(b.y, b.mo - 1, b.d));
  ub.setUTCFullYear(b.y);
  return Math.round((ub.getTime() - ua.getTime()) / 86400000);
}

/** Today's local calendar date. */
export function todayISO(now = new Date()) {
  return formatISO(now);
}

function weekdayIndex(iso) {
  const { y, mo, d } = req(iso);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  dt.setUTCFullYear(y);
  return dt.getUTCDay();
}

/** 'Friday, 5 March 2027' */
export function formatLong(iso) {
  const { y, mo, d } = req(iso);
  return `${WEEKDAYS_LONG[weekdayIndex(iso)]}, ${d} ${MONTHS_LONG[mo - 1]} ${y}`;
}

/** '5 Mar' */
export function formatShort(iso) {
  const { mo, d } = req(iso);
  return `${d} ${MONTHS_SHORT[mo - 1]}`;
}

/** 'Fri' */
export function weekdayShort(iso) {
  return WEEKDAYS_SHORT[weekdayIndex(iso)];
}

/** Day of week 0 (Sun) .. 6 (Sat). */
export function weekday(iso) {
  return weekdayIndex(iso);
}

/** 'R-21', 'R', 'R+7' */
export function offsetLabel(offset) {
  if (offset === 0) return 'R';
  return offset > 0 ? `R+${offset}` : `R${offset}`;
}

/** 'YYYYMMDD' */
export function compactDate(iso) {
  req(iso);
  return iso.replace(/-/g, '');
}
