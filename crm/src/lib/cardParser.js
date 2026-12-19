// Turns the raw OCR text of a business card into contact fields.
// Heuristic: pull out the things with a clear shape (email, phone, URL, handle,
// address) first, then guess name and company from the lines that are left.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g;
const URL = /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|co|fm|me|music|live|art|xyz|us|uk|de|ca|club|events|agency|studio|info|biz|app|tv|rocks|world|band|dj)(?:\/[^\s]*)?/gi;
const HANDLE = /(?:^|\s)@([a-z0-9._]{2,30})\b/gi;
const ZIP_LINE = /\b([A-Za-z .'-]+),?\s+([A-Z]{2})\s+(\d{5}(?:-\d{4})?)\b/;
const STREET = /^\d+\s+\w+.*\b(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|ct|court|pl|place|pkwy|hwy|suite|ste|unit|#)\b/i;

const SOCIAL_HINTS = [
  ['instagram', /\b(ig|insta|instagram)\b/i],
  ['tiktok', /\btiktok\b/i],
  ['x', /\b(twitter|x\.com)\b/i],
  ['soundcloud', /soundcloud/i],
  ['facebook', /\b(fb|facebook)\b/i],
  ['youtube', /youtube/i],
  ['spotify', /spotify/i],
  ['bandcamp', /bandcamp/i],
];

const TITLE_WORDS = /\b(founder|ceo|owner|manager|director|promoter|booker|booking|agent|producer|dj|artist|talent|coordinator|president|partner|curator|a&r|marketing|head|lead|engineer|designer|publicist)\b/i;
const COMPANY_WORDS = /\b(llc|inc|ltd|records|recordings|music|entertainment|events|productions|presents|collective|agency|group|studios?|club|lounge|hall|theat(?:er|re)|bar|media|label|sound)\b/i;

export function socialPlatformForUrl(url) {
  const u = url.toLowerCase();
  if (u.includes('instagram.com')) return 'instagram';
  if (u.includes('tiktok.com')) return 'tiktok';
  if (u.includes('twitter.com') || /(^|\/\/|\.)x\.com/.test(u)) return 'x';
  if (u.includes('soundcloud.com')) return 'soundcloud';
  if (u.includes('facebook.com')) return 'facebook';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('spotify.com')) return 'spotify';
  if (u.includes('bandcamp.com')) return 'bandcamp';
  if (u.includes('linkedin.com')) return 'linkedin';
  return null;
}

function cleanPhone(p) {
  return p.replace(/\s+/g, ' ').trim();
}

export function parseCardText(text) {
  const result = {
    name: '',
    company: '',
    title: '',
    emails: [],
    phones: [],
    links: [],
    socials: [],
    address: null,
  };
  if (!text) return result;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/[|•·]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 1);

  const used = new Set();
  const emails = new Set();

  lines.forEach((line, i) => {
    let consumed = false;
    for (const m of line.matchAll(EMAIL)) {
      emails.add(m[0].toLowerCase());
      consumed = true;
    }
    const withoutEmail = line.replace(EMAIL, ' ');

    for (const m of withoutEmail.matchAll(URL)) {
      const raw = m[0].replace(/[.,;]+$/, '');
      const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const platform = socialPlatformForUrl(url);
      if (platform) result.socials.push({ platform, value: url });
      else if (!result.links.some((l) => l.url === url)) result.links.push({ label: 'Website', url });
      consumed = true;
    }
    const withoutUrl = withoutEmail.replace(URL, ' ');

    for (const m of withoutUrl.matchAll(HANDLE)) {
      const hint = SOCIAL_HINTS.find(([, re]) => re.test(line));
      result.socials.push({ platform: hint ? hint[0] : 'instagram', value: `@${m[1]}` });
      consumed = true;
    }

    const phoneText = withoutUrl.replace(HANDLE, ' ');
    for (const m of phoneText.matchAll(PHONE)) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) continue;
      if (/^\d{5}(-\d{4})?$/.test(m[0].trim())) continue; // a ZIP, not a phone
      const before = phoneText.slice(0, m.index).toLowerCase();
      const label = /\b(m|mob|mobile|cell|c)\b[:.]?\s*$/.test(before)
        ? 'Mobile'
        : /\b(o|office|t|tel|w|work)\b[:.]?\s*$/.test(before)
          ? 'Office'
          : /\bfax\b/.test(before)
            ? 'Fax'
            : 'Phone';
      if (!result.phones.some((p) => p.value.replace(/\D/g, '') === digits)) {
        result.phones.push({ label, value: cleanPhone(m[0]) });
      }
      consumed = true;
    }

    const zip = ZIP_LINE.exec(line);
    if (zip && !result.address) {
      const prev = lines[i - 1];
      const street = prev && STREET.test(prev) ? prev : '';
      if (street) used.add(i - 1);
      result.address = {
        street,
        city: zip[1].replace(/^.*\d+\s+[^,]*,\s*/, '').trim(),
        region: zip[2],
        postal: zip[3],
        country: 'US',
      };
      consumed = true;
    } else if (STREET.test(line)) {
      // street line; picked up when the ZIP line follows
      if (ZIP_LINE.test(lines[i + 1] || '')) consumed = true;
    }

    if (consumed) used.add(i);
  });

  result.emails = [...emails].map((value) => ({ label: 'Email', value }));

  const rest = lines
    .map((line, i) => ({ line, i }))
    .filter(({ i, line }) => !used.has(i) && /[a-z]/i.test(line) && line.length <= 48);

  const companyLine =
    rest.find(({ line }) => COMPANY_WORDS.test(line) && !TITLE_WORDS.test(line)) ||
    rest.find(({ line }) => COMPANY_WORDS.test(line) && line.split(' ').length > 3);
  if (companyLine) result.company = companyLine.line;

  const titleLine = rest.find(
    ({ line, i }) => i !== companyLine?.i && TITLE_WORDS.test(line) && line.split(' ').length <= 6,
  );
  if (titleLine) result.title = titleLine.line;

  const looksLikeName = (l) =>
    /^[A-Za-z][A-Za-z'.-]*(\s+[A-Za-z][A-Za-z'.-]*){1,3}$/.test(l) && !COMPANY_WORDS.test(l) && !TITLE_WORDS.test(l);
  const nameLine = rest.find(({ line, i }) => i !== titleLine?.i && i !== companyLine?.i && looksLikeName(line));
  if (nameLine) result.name = toNameCase(nameLine.line);

  if (!result.company) {
    const other = rest.find(({ i }) => i !== titleLine?.i && i !== nameLine?.i);
    if (other) result.company = other.line;
  }
  if (!result.name && emails.size) {
    // fall back to the email's local part: jane.doe@ -> Jane Doe
    const local = [...emails][0].split('@')[0];
    if (/^[a-z]+[._][a-z]+$/.test(local)) result.name = toNameCase(local.replace(/[._]/, ' '));
  }
  return result;
}

function toNameCase(s) {
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s;
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
