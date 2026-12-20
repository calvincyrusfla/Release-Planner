import { TYPE_LABEL, displayName } from './contacts.js';

function cell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function contactsToRows(contacts) {
  const header = ['Name', 'Company', 'Title', 'Types', 'Tags', 'Phones', 'Emails', 'Socials', 'Links', 'Addresses', 'Open deadlines'];
  const rows = contacts.map((c) => [
    displayName(c),
    c.company,
    c.title,
    (c.types || []).map((t) => TYPE_LABEL[t] || t).join('; '),
    (c.tags || []).join('; '),
    (c.phones || []).map((p) => `${p.label}: ${p.value}`).join('; '),
    (c.emails || []).map((e) => e.value).join('; '),
    (c.socials || []).map((s) => `${s.platform}: ${s.value}`).join('; '),
    (c.links || []).map((l) => l.url).join('; '),
    (c.addresses || []).map((a) => [a.street, a.city, a.region, a.postal, a.country].filter(Boolean).join(', ')).join(' | '),
    (c.notes || []).filter((n) => n.deadline && !n.done).map((n) => `${n.deadline}: ${n.text}`).join(' | '),
  ]);
  return [header, ...rows].map((r) => r.map((v) => v ?? ''));
}

export function contactsToCsv(contacts) {
  return contactsToRows(contacts).map((r) => r.map(cell).join(',')).join('\n');
}
