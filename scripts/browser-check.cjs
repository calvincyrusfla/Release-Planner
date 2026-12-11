// Browser check (Phase 4b, qa-tester). Runs every UI feature against docs/requirements.md
// in headless Chromium using the globally installed Playwright library.
//
//   npm run build && (npx vite preview --port 4173 --strictPort &) && sleep 2
//   NODE_PATH=/opt/node22/lib/node_modules node scripts/browser-check.cjs
//
// Prints PASS/FAIL per check and exits 1 if any check fails. Screenshots go to docs/screenshots/.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const TODAY = process.env.TODAY || '2026-12-11'; // frozen "today" (local date in the context time zone)
const TZ = process.env.BROWSER_TZ || 'Europe/Berlin';
const SHOTS = path.join(__dirname, '..', 'docs', 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
async function check(id, name, fn) {
  try {
    const detail = await fn();
    results.push({ id, name, ok: true, detail: detail || '' });
    console.log(`PASS ${id} ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (e) {
    results.push({ id, name, ok: false, detail: e.message.split('\n')[0] });
    console.log(`FAIL ${id} ${name} — ${e.message.split('\n')[0]}`);
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

// Pure date helpers on 'YYYY-MM-DD' (UTC math, no time-zone drift).
const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
};

async function shot(page, name, opts = {}) {
  const p = path.join(SHOTS, name);
  await page.screenshot({ path: p, ...opts });
  return p;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newContext = async (opts = {}) => {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 1,
      locale: 'en-GB',
      timezoneId: TZ,
      acceptDownloads: true,
      ...opts,
    });
    await ctx.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    await ctx.addInitScript(() => {
      window.__printCalls = 0;
      window.print = () => {
        window.__printCalls += 1;
      };
    });
    return ctx;
  };
  const watch = (page, label) => {
    page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`[${label}] console: ${m.text()}`));
  };

  const ctx = await newContext();
  const page = await ctx.newPage();
  watch(page, 'desktop');

  const tab = (name) => page.getByRole('tab', { name });
  const panel = () => page.locator('[role=tabpanel]:not([hidden])');
  const setDate = async (iso) => page.getByLabel('Release date').fill(iso);
  const generate = async () => {
    await page.getByRole('button', { name: 'Generate plan' }).click();
    await page.getByRole('tablist').waitFor();
  };

  // ---------- 1. Load ----------
  await check('1', 'Page loads with no console/page errors', async () => {
    const res = await page.goto(BASE, { waitUntil: 'networkidle' });
    assert(res.ok(), `HTTP ${res.status()}`);
    await page.getByRole('heading', { name: /Release-Plan/ }).waitFor();
    assert(errors.length === 0, errors.join(' | '));
    return `title "${await page.title()}"`;
  });

  // ---------- 2. Validation ----------
  await check('2a', 'FR-01 empty submit: 5 required-field errors, nothing generated', async () => {
    await page.getByRole('button', { name: 'Generate plan' }).click();
    const errs = page.locator('.field-error');
    const n = await errs.count();
    const ids = await errs.evaluateAll((els) => els.map((e) => e.id));
    for (const f of ['artist', 'title', 'genre', 'releaseDate', 'distributor']) {
      assert(ids.includes(`f-${f}-error`), `missing error for ${f}`);
      const db = await page.locator(`#f-${f}`).getAttribute('aria-describedby');
      assert(db && db.includes(`f-${f}-error`), `${f} error not tied via aria-describedby`);
      assert((await page.locator(`#f-${f}`).getAttribute('aria-invalid')) === 'true', `${f} not aria-invalid`);
    }
    assert(n === 5, `expected 5 errors, got ${n}`);
    assert((await page.getByRole('tablist').count()) === 0, 'tabs were generated');
    const focused = await page.evaluate(() => document.activeElement.id);
    return `5 errors, focus moved to #${focused}`;
  });

  await check('2b', 'FR-01 BPM 300 on blur shows "BPM must be 40–220"', async () => {
    await page.getByLabel('BPM').fill('300');
    await page.getByLabel('BPM').blur();
    await page.locator('#f-bpm-error').waitFor({ timeout: 2000 });
    const t = await page.locator('#f-bpm-error').innerText();
    assert(t === 'BPM must be 40–220', `got "${t}"`);
    await page.getByLabel('BPM').fill('');
    await page.getByLabel('BPM').blur();
  });

  await check('2c', 'FR-02 empty date shows "Enter a real date as YYYY-MM-DD"', async () => {
    const t = await page.locator('#f-releaseDate-error').innerText();
    assert(t === 'Enter a real date as YYYY-MM-DD', `got "${t}"`);
  });

  await check('2d', 'FR-02 browser date input rejects 2027-02-30 and 2027-13-01 (sanitised to empty → error)', async () => {
    for (const bad of ['2027-02-30', '2027-13-01', '05/03/2027']) {
      const v = await page.getByLabel('Release date').evaluate((el, val) => {
        el.value = val;
        return el.value;
      }, bad);
      assert(v === '', `date input kept "${v}" for ${bad}`);
    }
  });

  await check('2e', 'FR-02 invalid saved date (2027-02-30 in localStorage) is rejected on submit', async () => {
    const p2 = await ctx.newPage();
    watch(p2, 'fr02');
    await p2.goto(BASE);
    await p2.evaluate(() => {
      localStorage.clear();
      localStorage.setItem(
        'rpg.form.v1',
        JSON.stringify({ artist: 'A', title: 'B', genre: 'house', releaseDate: '2027-02-30', distributor: 'DistroKid' }),
      );
    });
    await p2.reload();
    await p2.getByRole('button', { name: 'Generate plan' }).click();
    const t = await p2.locator('#f-releaseDate-error').innerText({ timeout: 2000 });
    assert(t === 'Enter a real date as YYYY-MM-DD', `got "${t}"`);
    assert((await p2.getByRole('tablist').count()) === 0, 'plan generated from invalid date');
    await p2.evaluate(() => localStorage.clear());
    await p2.close();
  });

  // ---------- 3. Fill example, generate, tabs ----------
  let release;
  await check('3a', 'Fill example → Generate → three tabs', async () => {
    await page.getByRole('button', { name: 'Fill example' }).click();
    release = await page.getByLabel('Release date').inputValue();
    await generate();
    const names = await page.getByRole('tab').allInnerTexts();
    assert(names.join('|') === 'Timeline|Pitch Copy|Promo Calendar', names.join('|'));
    assert((await page.locator('.field-error').count()) === 0, 'errors after example');
    return `release ${release}`;
  });

  await check('3b', 'Tabs keyboard: ArrowRight/ArrowLeft/Home/End move aria-selected and focus', async () => {
    await tab('Timeline').click();
    const sel = async () =>
      page.locator('[role=tab][aria-selected=true]').innerText();
    await page.keyboard.press('ArrowRight');
    assert((await sel()) === 'Pitch Copy', `after → got ${await sel()}`);
    await page.keyboard.press('ArrowRight');
    assert((await sel()) === 'Promo Calendar', `after →→ got ${await sel()}`);
    await page.keyboard.press('ArrowRight');
    assert((await sel()) === 'Timeline', 'wrap → failed');
    await page.keyboard.press('ArrowLeft');
    assert((await sel()) === 'Promo Calendar', 'wrap ← failed');
    await page.keyboard.press('Home');
    assert((await sel()) === 'Timeline', 'Home failed');
    await page.keyboard.press('End');
    assert((await sel()) === 'Promo Calendar', 'End failed');
    const focused = await page.evaluate(() => document.activeElement.getAttribute('role') + ':' + document.activeElement.textContent);
    assert(focused === 'tab:Promo Calendar', `focus on ${focused}`);
    const hidden = await page.locator('[role=tabpanel][hidden]').count();
    assert(hidden === 2, `expected 2 hidden panels, got ${hidden}`);
    const tabindex = await page.locator('[role=tab][tabindex="0"]').count();
    assert(tabindex === 1, 'roving tabindex broken');
    await tab('Timeline').click();
  });

  // ---------- 4. Timeline ----------
  let timelineCount = 0;
  await check('4a', 'Timeline: items with dates, phase chips, text status pills', async () => {
    const items = panel().locator('.timeline-item');
    timelineCount = await items.count();
    assert(timelineCount >= 21, `only ${timelineCount} items`);
    const info = await items.evaluateAll((els) =>
      els.map((el) => ({
        date: el.querySelector('.timeline-date time')?.getAttribute('datetime'),
        chip: el.querySelector('.phase-chip')?.textContent.trim(),
        pill: el.querySelector('.status-pill')?.textContent.trim(),
      })),
    );
    for (const i of info) {
      assert(/^\d{4}-\d{2}-\d{2}$/.test(i.date || ''), `bad date ${i.date}`);
      assert(i.chip, 'missing phase chip');
      assert(['On track', 'Do ASAP', 'Missed', 'Today', 'Released'].includes(i.pill), `pill "${i.pill}"`);
    }
    const sorted = info.every((x, k) => k === 0 || info[k - 1].date <= x.date);
    assert(sorted, 'items not sorted by date');
    assert((await panel().locator('.banner').count()) === 0, 'runway banner shown with 12-week runway');
    await shot(page, 'desktop-timeline.png');
    return `${timelineCount} items, sorted, no runway banner at R-${Math.round((Date.parse(release) - Date.parse(TODAY)) / 864e5)}`;
  });

  // ---------- 5. Pitch Copy ----------
  await check('5a', 'Pitch Copy: 10 cards with "n / limit unit" counters', async () => {
    await tab('Pitch Copy').click();
    const cards = panel().locator('.copy-card');
    const n = await cards.count();
    assert(n === 10, `${n} cards`);
    const counters = await cards.evaluateAll((els) => els.map((el) => el.querySelector('.counter')?.textContent.trim()));
    for (const c of counters) assert(/^\d+ \/ \d+ (chars|words|tags)$/.test(c), `counter "${c}"`);
    const overs = await panel().locator('.counter.over').count();
    assert(overs === 0, `${overs} generated texts are over limit`);
    await shot(page, 'desktop-pitch-copy.png');
    return counters.slice(0, 3).join('; ') + '; …';
  });

  const spotify = () => page.locator('#text-spotify-pitch');
  const spotifyCounter = () => page.locator('#count-spotify-pitch');
  await check('5b', 'FR-09 Spotify pitch over 500 chars → over state with text', async () => {
    const orig = await spotify().inputValue();
    await spotify().click();
    await page.keyboard.press('End');
    const extra = 'x'.repeat(Math.max(0, 510 - [...orig].length));
    await spotify().pressSequentially(extra.slice(0, 5)); // keystroke-level updates
    await spotify().fill(orig + extra);
    const t = await spotifyCounter().innerText();
    const cls = await spotifyCounter().getAttribute('class');
    assert(/over/.test(cls), `class "${cls}"`);
    assert(/^510 \/ 500 chars · 10 over$/.test(t), `counter "${t}"`);
    return t;
  });

  await check('5c', 'FR-14 typing "guaranteed streams" in a copy box shows the ethics warning', async () => {
    const before = await spotify().inputValue();
    await spotify().fill(before + ' guaranteed streams');
    const card = page.locator('.copy-card').filter({ has: page.locator('#text-spotify-pitch') });
    const warn = card.locator('.banner-danger');
    await warn.waitFor({ timeout: 2000 });
    const text = await warn.innerText();
    assert(/guaranteed streams/.test(text), text);
    const href = await warn.locator('a').getAttribute('href');
    assert(/spotify\.com/.test(href || ''), `policy link ${href}`);
    return `policy link ${href}`;
  });

  await check('5d', 'FR-14 ethics warning also shows for a form field (mood)', async () => {
    const mood = page.getByLabel('Mood');
    const old = await mood.inputValue();
    await mood.fill('Buy Followers now');
    const warn = page.locator('.form .banner-danger');
    await warn.waitFor({ timeout: 2000 });
    await mood.fill(old);
    assert((await page.locator('.form .banner-danger').count()) === 0, 'warning did not clear');
  });

  await check('5e', 'FR-09 edit survives switching tabs', async () => {
    const edited = await spotify().inputValue();
    await tab('Timeline').click();
    await tab('Pitch Copy').click();
    const after = await spotify().inputValue();
    assert(after === edited, 'edit lost');
    assert(after.endsWith('guaranteed streams'), 'edit lost');
  });

  // ---------- 6. Copy buttons ----------
  await check('6a', 'FR-11 per-card Copy → clipboard equals card text, live region "Copied"', async () => {
    const card = page.locator('.copy-card').nth(1);
    const text = await card.locator('textarea').inputValue();
    await card.getByRole('button', { name: /^Copy / }).click();
    await page.waitForFunction(() => document.querySelector('.live-region').textContent === 'Copied', null, { timeout: 2000 });
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert(clip === text, 'clipboard differs from card text');
    const live = page.locator('[role=status][aria-live=polite]');
    assert((await live.count()) === 1, 'no polite live region');
    return `${[...clip].length} chars`;
  });

  await check('6b', 'FR-11 edited card Copy copies the edited text', async () => {
    const text = await spotify().inputValue();
    const card = page.locator('.copy-card').filter({ has: page.locator('#text-spotify-pitch') });
    const label = await card.locator('h3').innerText();
    await card.getByRole('button', { name: `Copy ${label}` }).click();
    await page.waitForTimeout(150);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert(clip === text, 'clipboard differs from edited text');
  });

  for (const [tabName, needle] of [
    ['Timeline', 'Spotify for Artists editorial pitch'],
    ['Pitch Copy', 'guaranteed streams'],
    ['Promo Calendar', 'Night Drive'],
  ]) {
    await check(`6c-${tabName}`, `FR-11 "Copy all" on ${tabName} puts tab text on clipboard`, async () => {
      await tab(tabName).click();
      await page.evaluate(() => navigator.clipboard.writeText(''));
      await panel().getByRole('button', { name: 'Copy all' }).click();
      await page.waitForFunction(() => document.querySelector('.live-region').textContent === 'Copied', null, { timeout: 2000 });
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      assert(clip.includes('Nova Lights') && clip.includes(needle), `clipboard lacks "${needle}"`);
      return `${clip.split('\n').length} lines`;
    });
  }

  // ---------- 7. Downloads ----------
  const promoDayCount = async () => {
    await tab('Promo Calendar').click();
    return panel().locator('.calendar-day:not(.is-empty)').count();
  };
  const dlDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'rpg-dl-'));
  async function grab(label) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), panel().getByRole('button', { name: label }).click()]);
    const p = path.join(dlDir, dl.suggestedFilename());
    await dl.saveAs(p);
    return { name: dl.suggestedFilename(), buf: fs.readFileSync(p) };
  }
  const kinds = { Timeline: 'timeline', 'Pitch Copy': 'copy', 'Promo Calendar': 'promo' };
  for (const tabName of Object.keys(kinds)) {
    for (const ext of ['md', 'txt', 'ics']) {
      if (ext === 'ics' && tabName === 'Pitch Copy') {
        await check('7-copy-ics', 'Pitch Copy has no .ics button', async () => {
          await tab(tabName).click();
          assert((await panel().getByRole('button', { name: 'Download .ics' }).count()) === 0, '.ics shown on Pitch Copy');
        });
        continue;
      }
      await check(`7-${kinds[tabName]}-${ext}`, `FR-12 ${tabName} Download .${ext}`, async () => {
        let expected = null;
        if (ext === 'ics') expected = tabName === 'Timeline' ? timelineCount : await promoDayCount();
        await tab(tabName).click();
        const { name, buf } = await grab(`Download .${ext}`);
        const want = `nova-lights-night-drive-${kinds[tabName]}.${ext}`;
        assert(name === want, `filename ${name}, expected ${want}`);
        const body = buf.toString('utf8');
        assert(Buffer.from(body, 'utf8').equals(buf), 'not valid UTF-8');
        if (ext === 'md') assert(/^# /m.test(body) && body.includes('Nova Lights'), 'markdown lacks heading/artist');
        if (ext === 'txt') assert(body.includes('Nova Lights') && !/^#+ /m.test(body), 'txt lacks artist or has md headings');
        if (tabName === 'Pitch Copy') assert(body.includes('guaranteed streams'), 'download lacks the edited text');
        if (ext === 'ics') {
          assert(body.startsWith('BEGIN:VCALENDAR\r\n'), 'does not start with BEGIN:VCALENDAR CRLF');
          assert(!/[^\r]\n/.test(body) && !/\r(?!\n)/.test(body), 'non-CRLF line ending');
          const lines = body.split('\r\n');
          const long = lines.filter((l) => Buffer.byteLength(l, 'utf8') > 75);
          assert(long.length === 0, `${long.length} lines > 75 octets`);
          for (const k of ['VERSION:2.0', 'PRODID:', 'END:VCALENDAR']) assert(body.includes(k), `missing ${k}`);
          const unfolded = body.replace(/\r\n[ \t]/g, '');
          const vevents = (unfolded.match(/^BEGIN:VEVENT$/gm) || []).length;
          assert(vevents === expected, `${vevents} VEVENTs, expected ${expected}`);
          const uids = unfolded.match(/^UID:.*$/gm) || [];
          assert(new Set(uids).size === vevents, 'UIDs not unique');
          assert((unfolded.match(/^DTSTART;VALUE=DATE:\d{8}$/gm) || []).length === vevents, 'DTSTART not all-day');
          assert((unfolded.match(/^DTSTAMP:\d{8}T\d{6}Z$/gm) || []).length === vevents, 'DTSTAMP missing');
          if (tabName === 'Timeline') assert(unfolded.includes(`DTSTART;VALUE=DATE:${release.replace(/-/g, '')}`), 'release day event missing');
          return `${name}, ${vevents} VEVENTs, ${lines.length} lines`;
        }
        return `${name}, ${buf.length} bytes`;
      });
    }
  }

  // ---------- 8. Print ----------
  await check('8a', 'FR-11 Print button calls window.print()', async () => {
    await tab('Timeline').click();
    const before = await page.evaluate(() => window.__printCalls);
    await panel().getByRole('button', { name: 'Print' }).click();
    const after = await page.evaluate(() => window.__printCalls);
    assert(after === before + 1, `print calls ${before} → ${after}`);
  });

  await check('8b', 'FR-11 print media: form, tabs, buttons, nav, footer hidden; active panel visible', async () => {
    await page.emulateMedia({ media: 'print' });
    const vis = async (sel) => page.locator(sel).first().isVisible();
    assert(!(await vis('.form-panel')), 'form panel visible');
    assert(!(await vis('[role=tablist]')), 'tablist visible');
    assert(!(await vis('.app-footer')), 'footer visible');
    assert(!(await vis('.app-header nav')), 'nav visible');
    assert((await page.locator('button:visible').count()) === 0, 'buttons visible in print');
    assert(await vis('#panel-timeline'), 'active panel hidden');
    assert((await page.locator('[role=tabpanel]:visible').count()) === 1, 'more than one panel printed');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const fg = await page.evaluate(() => getComputedStyle(document.querySelector('.timeline-title')).color);
    assert(bg === 'rgb(255, 255, 255)', `body bg ${bg}`);
    assert(fg === 'rgb(0, 0, 0)', `text colour ${fg}`);
    await shot(page, 'print-timeline.png');
    await page.pdf({ path: path.join(dlDir, 'print.pdf'), format: 'A4' });
    await page.emulateMedia({ media: 'screen' });
    return 'black on white';
  });

  // ---------- 9. Promo Calendar ----------
  await check('9a', 'FR-10 Promo Calendar has 71 days R-42..R+28 when release ≥ 42 days out', async () => {
    await tab('Promo Calendar').click();
    const days = await panel().locator('.calendar-day:not(.is-empty) time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')));
    assert(days.length === 71, `${days.length} days`);
    assert(days[0] === addDays(release, -42), `first ${days[0]}`);
    assert(days[70] === addDays(release, 28), `last ${days[70]}`);
    assert(new Set(days).size === 71, 'duplicate dates');
    const rel = panel().locator('.calendar-day.release');
    assert((await rel.count()) === 1, 'release marker missing');
    assert((await rel.locator('time').getAttribute('datetime')) === release, 'release marker on wrong day');
    assert(/Release day/.test(await rel.innerText()), 'release marker has no text');
    assert((await rel.locator('.phase-chip').innerText()).length > 0, 'no phase chip');
    await panel().locator('.calendar-day.release').scrollIntoViewIfNeeded();
    await shot(page, 'desktop-promo-calendar.png');
    return `${days[0]} … ${days[70]}, release marker on ${release}`;
  });

  // ---------- 4 (continued). Runway scenarios ----------
  await check('4b', 'FR-05 release 20 days out → critical banner naming distributor minimum + ASAP/Missed pills', async () => {
    await setDate(addDays(TODAY, 20));
    await generate();
    await tab('Timeline').click();
    const banner = panel().locator('.banner-danger');
    await banner.waitFor({ timeout: 2000 });
    const text = await banner.innerText();
    assert(/Very short runway/.test(text), text);
    assert(/DistroKid needs at least \d+ days/.test(text), `no distributor minimum: ${text}`);
    const pills = await panel().locator('.status-pill').allInnerTexts();
    const asap = pills.filter((p) => p === 'Do ASAP').length;
    const missed = pills.filter((p) => p === 'Missed').length;
    assert(asap > 0, 'no ASAP pills');
    assert(missed > 0, 'no Missed pills');
    const today = panel().locator('.timeline-item').filter({ hasText: 'Do ASAP' }).first().locator('time').first();
    assert((await today.getAttribute('datetime')) === TODAY, 'ASAP item not dated today');
    await shot(page, 'desktop-timeline-short-runway.png');
    return `${asap} ASAP, ${missed} Missed`;
  });

  await check('9b', 'FR-10 Promo Calendar (R-20): no past days, today + release markers, announce on today', async () => {
    await tab('Promo Calendar').click();
    const days = await panel().locator('.calendar-day:not(.is-empty) time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')));
    assert(days[0] === TODAY, `first day ${days[0]}`);
    assert(days.every((d) => d >= TODAY), 'past days shown');
    const t = panel().locator('.calendar-day.today');
    assert((await t.count()) === 1, 'today marker missing');
    assert((await t.getAttribute('aria-current')) === 'date', 'today lacks aria-current=date');
    assert(/Today/.test(await t.innerText()), 'today marker has no text');
    const chip = await t.locator('.phase-chip').innerText();
    assert(/announce/i.test(chip), `today's entry phase is "${chip}", expected Announce`);
    assert((await panel().locator('.calendar-day.release').count()) === 1, 'release marker missing');
    return `${days.length} days from ${days[0]}`;
  });

  await check('4c', 'FR-06 release 4 days out → Spotify pitch Missed, < 28-day banner', async () => {
    await setDate(addDays(TODAY, 4));
    await generate();
    await tab('Timeline').click();
    const item = panel().locator('.timeline-item').filter({ has: page.locator('.timeline-title', { hasText: 'Spotify for Artists editorial pitch' }) });
    assert((await item.count()) === 1, 'spotify pitch item missing');
    const pill = await item.locator('.status-pill').innerText();
    assert(pill === 'Missed', `pill "${pill}"`);
    assert(/Release Radar/.test(await item.innerText()), 'missed advice lacks Release Radar');
    assert((await panel().locator('.banner-danger').count()) === 1, 'critical banner missing');
    const rel = panel().locator('.timeline-item').filter({ has: page.locator('.timeline-title', { hasText: /^Release day/ }) });
    const relPill = (await rel.count()) ? await rel.first().locator('.status-pill').innerText() : '(none)';
    assert(relPill === 'On track', `release pill ${relPill}`);
  });

  await check('4d', 'FR-06 release today → release item shown as "Today"', async () => {
    await setDate(TODAY);
    await generate();
    const pills = await panel()
      .locator('.timeline-item')
      .evaluateAll((els) => els.map((e) => e.querySelector('.status-pill').textContent));
    assert(pills.includes('Today'), `pills: ${[...new Set(pills)].join(',')}`);
  });

  await check('4e', 'FR-07 release 10 days ago → Post-release notice, grouped lists, pre-R items Missed', async () => {
    await setDate(addDays(TODAY, -10));
    await generate();
    await tab('Timeline').click();
    const text = await panel().innerText();
    assert(/Post-release/.test(text), 'no Post-release notice');
    assert(/Before release \(for the record\)/.test(text), 'no "Before release" group');
    const before = panel().locator('ol.timeline').nth(1).locator('.status-pill');
    const vals = await before.allInnerTexts();
    assert(vals.length > 0 && vals.every((v) => v === 'Missed'), `pre-R statuses ${[...new Set(vals)].join(',')}`);
    await shot(page, 'desktop-timeline-post-release.png');
    return `${vals.length} pre-release items all Missed`;
  });

  await check('4f', 'FR-07 release 40 days ago → plan window ended notice + Promo Calendar empty state', async () => {
    await setDate(addDays(TODAY, -40));
    await generate();
    await tab('Timeline').click();
    assert(/Plan window ended/.test(await panel().innerText()), 'no ended notice');
    await tab('Promo Calendar').click();
    assert(/promo window has ended/.test(await panel().innerText()), 'no empty state');
    assert((await panel().getByRole('button', { name: 'Download .ics' }).count()) === 0, '.ics offered for empty calendar');
  });

  // restore the example for later checks
  await page.getByRole('button', { name: 'Fill example' }).click();
  await generate();
  await tab('Timeline').click();

  // ---------- 10. Resources ----------
  await check('10', 'FR-13 footer "Resources" → groups, links, repo, target=_blank + noopener; back works', async () => {
    await page.locator('footer').getByRole('link', { name: 'Resources' }).click();
    await page.waitForURL(/#\/resources$/);
    await page.locator('.resources').waitFor();
    const groups = await page.locator('.resource-group').count();
    assert(groups >= 3, `${groups} groups`);
    const links = await page.locator('a[href^="http"]').evaluateAll((els) =>
      els.map((a) => ({ href: a.href, target: a.target, rel: a.rel })),
    );
    const resLinks = await page.locator('.resources a[href^="http"]').count();
    assert(resLinks >= 30, `only ${resLinks} links`);
    assert(links.some((l) => l.href.replace(/\/$/, '') === 'https://github.com/calvincyrusfla/Release-Planner'), 'repo link missing');
    const bad = links.filter((l) => l.target !== '_blank' || !/noopener/.test(l.rel) || !/noreferrer/.test(l.rel));
    assert(bad.length === 0, `${bad.length} external links lack target/rel, e.g. ${bad[0] && bad[0].href}`);
    const unverified = await page.locator('.resources .unverified').count();
    assert(unverified >= 1, 'no (unverified) labels');
    const pageText = await page.locator('.resources').innerText();
    for (const s of ['vite', 'netlify']) assert(new RegExp(s, 'i').test(pageText), `no ${s} docs`);
    await shot(page, 'desktop-resources.png');
    await page.getByRole('link', { name: 'Back to the planner' }).click();
    await page.getByRole('tablist').waitFor({ timeout: 2000 });
    return `${groups} groups, ${resLinks} external links, ${unverified} unverified labels`;
  });

  // ---------- 12. Reload restores state ----------
  await check('12', 'FR-15 reload restores form, plan and copy edits from localStorage', async () => {
    await tab('Pitch Copy').click();
    await spotify().fill('Edited before reload');
    await page.reload();
    await page.getByRole('tablist').waitFor({ timeout: 3000 });
    assert((await page.getByLabel('Artist').inputValue()) === 'Nova Lights', 'artist not restored');
    assert((await page.getByLabel('Release date').inputValue()) === release, 'date not restored');
    await tab('Pitch Copy').click();
    assert((await spotify().inputValue()) === 'Edited before reload', 'copy edit not restored');
    assert(/saved in this browser only/.test(await page.locator('#form-privacy').innerText()), 'no on-device notice');
    await page.locator('.copy-card').filter({ has: page.locator('#text-spotify-pitch') }).getByRole('button', { name: 'Reset' }).click();
  });

  // ---------- 13. Accessibility basics ----------
  await check('13a', 'NFR-04 every input/select/textarea has an associated label', async () => {
    for (const t of ['Timeline', 'Pitch Copy', 'Promo Calendar']) {
      await tab(t).click();
      const unlabelled = await page.evaluate(() =>
        [...document.querySelectorAll('input, select, textarea')]
          .filter((el) => el.type !== 'hidden')
          .filter((el) => !(el.labels && el.labels.length) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
          .map((el) => el.name || el.id),
      );
      assert(unlabelled.length === 0, `${t}: unlabelled ${unlabelled.join(',')}`);
    }
    const n = await page.locator('input, select, textarea').count();
    return `${n} controls on Promo tab view, all labelled`;
  });

  await check('13b', 'NFR-04 keyboard focus is visible (:focus-visible outline)', async () => {
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    const seen = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      const s = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        return {
          tag: el.tagName + (el.id ? '#' + el.id : ''),
          fv: el.matches(':focus-visible'),
          outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
          ok: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
        };
      });
      seen.push(s);
    }
    const bad = seen.filter((s) => !s.ok || !s.fv);
    assert(bad.length === 0, `no visible focus on ${bad.map((b) => b.tag + ' ' + b.outline).join(', ')}`);
    await page.getByLabel('Artist').focus();
    return `${seen.length} stops, e.g. ${seen[seen.length - 1].tag}: ${seen[seen.length - 1].outline}`;
  });

  await check('13c', 'NFR-04 tabs pattern roles: tablist/tab/tabpanel with aria-controls/labelledby', async () => {
    assert((await page.locator('[role=tablist][aria-label]').count()) === 1, 'tablist missing or unlabelled');
    const tabs = await page.locator('[role=tab]').evaluateAll((els) =>
      els.map((t) => ({ c: t.getAttribute('aria-controls'), id: t.id, s: t.getAttribute('aria-selected') })),
    );
    assert(tabs.length === 3, `${tabs.length} tabs`);
    for (const t of tabs) {
      const p = page.locator(`#${t.c}`);
      assert((await p.getAttribute('role')) === 'tabpanel', `${t.c} not tabpanel`);
      assert((await p.getAttribute('aria-labelledby')) === t.id, `${t.c} labelledby mismatch`);
    }
    assert(tabs.filter((t) => t.s === 'true').length === 1, 'not exactly one selected tab');
  });

  await check('13d', 'WCAG 2.5.8 buttons, tabs and checkbox/radio labels in the planner are ≥ 24×24 px', async () => {
    await tab('Pitch Copy').click();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('button, [role=tab], .action-bar a, input[type=checkbox], input[type=radio]')]
        .filter((el) => el.offsetParent !== null)
        .map((el) => {
          // a checkbox/radio wrapped in its <label> is activated by the whole label, so the label is the target
          const target = /checkbox|radio/.test(el.type) && el.closest('label') ? el.closest('label') : el;
          const r = target.getBoundingClientRect();
          return { t: (el.textContent || el.name || el.tagName).trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((r) => r.w < 24 || r.h < 24),
    );
    assert(small.length === 0, `${small.length} small targets, e.g. ${JSON.stringify(small.slice(0, 3))}`);
  });

  await check('1b', 'No console errors or page errors across the desktop run', async () => {
    assert(errors.length === 0, errors.slice(0, 3).join(' | '));
  });

  // Desktop overview screenshot (top of page with form + timeline).
  await tab('Timeline').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, 'desktop-1280x900.png');

  // ---------- 11. Mobile ----------
  const mctx = await newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const m = await mctx.newPage();
  watch(m, 'mobile');
  const noHScroll = () => m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await check('11a', 'NFR-03 mobile 390×844: planner (empty) has no horizontal scroll', async () => {
    await m.goto(BASE, { waitUntil: 'networkidle' });
    assert(await noHScroll(), `scrollWidth ${await m.evaluate(() => document.documentElement.scrollWidth)}`);
    await shot(m, 'mobile-390-form.png');
  });
  await check('11b', 'NFR-03 mobile: generated plan, every tab, no horizontal scroll; tabs tappable', async () => {
    await m.getByRole('button', { name: 'Fill example' }).tap();
    await m.getByRole('button', { name: 'Generate plan' }).tap();
    await m.getByRole('tablist').waitFor();
    const widths = [];
    for (const t of ['Timeline', 'Pitch Copy', 'Promo Calendar']) {
      await m.getByRole('tab', { name: t }).tap();
      const sel = await m.getByRole('tab', { name: t }).getAttribute('aria-selected');
      assert(sel === 'true', `${t} not selected after tap`);
      const box = await m.getByRole('tab', { name: t }).boundingBox();
      assert(box.height >= 24 && box.width >= 24, `${t} tab ${box.width}×${box.height}`);
      assert(box.x >= 0 && box.x + box.width <= 390, `${t} tab off-screen (${Math.round(box.x)}+${Math.round(box.width)})`);
      const sw = await m.evaluate(() => document.documentElement.scrollWidth);
      widths.push(`${t}:${sw}`);
      assert(sw <= 390, `${t} scrollWidth ${sw}`);
      await m.getByRole('tablist').evaluate((el) => el.scrollIntoView({ block: 'start' }));
      const file = { Timeline: 'mobile-390-timeline.png', 'Pitch Copy': 'mobile-390-pitch-copy.png', 'Promo Calendar': 'mobile-390-promo.png' }[t];
      await shot(m, file);
    }
    return widths.join(', ');
  });
  await check('11c', 'NFR-03 mobile: Resources page has no horizontal scroll', async () => {
    await m.goto(`${BASE}/#/resources`);
    await m.locator('.resources').waitFor();
    assert(await noHScroll(), `scrollWidth ${await m.evaluate(() => document.documentElement.scrollWidth)}`);
    await shot(m, 'mobile-390-resources.png');
  });
  await check('11d', 'No console errors on mobile', async () => {
    const mob = errors.filter((e) => e.startsWith('[mobile]'));
    assert(mob.length === 0, mob.join(' | '));
  });

  const chromiumVersion = browser.version();
  await browser.close();

  const pass = results.filter((r) => r.ok).length;
  const fail = results.length - pass;
  const env = `Chromium ${chromiumVersion} · Playwright ${require('playwright/package.json').version} · TZ ${TZ} · today ${TODAY}`;
  console.log(`\n${env}`);
  console.log(`RESULT: ${pass} passed, ${fail} failed, ${results.length} checks`);
  fs.writeFileSync(path.join(dlDir, 'results.json'), JSON.stringify({ env, results }, null, 2));
  console.log(`results: ${path.join(dlDir, 'results.json')}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
