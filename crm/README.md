# American Grime CRM

A contact book and tour planner for the American Grime label. It runs entirely in the browser:
no account, no server, no API key.

## What it does
- **Contacts**: artists, promoters, venues, home stays, agents, press and more. Each profile holds
  phone numbers, emails, social handles, links, tags, any number of locations/addresses, photos,
  videos and notes.
- **Tags**: free-form labels such as `hip-hop`, `bass`, `festival`. Spelling variants count as
  one tag: “Hip Hop”, “hip-hop” and “hiphop” are the same.
- **Search** (Dashboard and Contacts): finds contacts by name, company, tag, notes, phone, and by
  location: a Las Vegas, NV contact turns up for “las vegas”, “vegas”, “nevada” or “NV”; common
  city nicknames (NYC, LA, Philly, NOLA, ATX, DFW…) work too.
- **Business-card scan**: take a photo of a card (or pick one) and the app reads it on the device
  (Tesseract OCR) and fills in name, company, title, phone, email, website, socials and address.
  The card photo is kept on the profile. Always check the fields before saving.
- **Spreadsheet import** (Contacts → Import spreadsheet): bring in an Excel (.xlsx) or CSV list.
  The app picks the right sheet, finds the header row, guesses what each column is (“Cell”,
  “IG”, “Market”, “Follow-up date”…), lets you correct it, and shows a row-by-row preview before
  anything is saved. Rows that match an existing contact (same email, phone, or name + company)
  add their new details to it instead of creating a duplicate; nothing is overwritten. Every
  import is tagged (e.g. `#imported 2026-12-20`) and can be undone in one click. There's a
  ready-made Excel template, and Team & backup → *Export to Excel* produces a file in the same
  shape. Old `.xls` and Numbers files need saving as .xlsx or CSV first.
- **Notes with deadlines**: any note can carry a deadline date (e.g. a release due 2027-01-05).
  Tick it off when done.
- **Dashboard**: overdue, next 7 days, next 30 days and later deadlines; upcoming tour dates; totals.
- **Tour Builder**: add cities and dates (one at a time, or paste a list such as
  `2027-03-01 Austin, TX`). For every stop it lists contacts within 80 miles (adjustable),
  filtered by type: promoters and venues for extra shows, home stays instead of hotels.
- **Backup**: download everything (including photos and videos) as one JSON file, import it on
  another device, or export contacts to CSV for a spreadsheet.

## Where the data lives
Two modes:
- **This device only** (default): the browser's IndexedDB. Different browsers or computers do
  not share data; move it with Team & backup → download / import.
- **Team database**: a shared Supabase project. Everyone signs in, only emails on the team list
  can see anything, and changes appear for everyone live. Setup: [TEAM-SETUP.md](TEAM-SETUP.md).

Either way, download a full backup now and then.

## How locations work
Cities are matched against a built-in list of ~38,000 places from [GeoNames](https://www.geonames.org/)
(CC BY 4.0): every US and Canadian place with 1,000+ people, and every other city with 15,000+.
Distances are straight-line ("as the crow flies") from city centre to city centre, so a contact
in a small town not on the list should be given the nearest listed town.

## Commands
```bash
npm install
npm run dev       # http://localhost:5173 (builds the city list and OCR files first)
npm test          # unit tests
npm run build     # production build in dist/
```

## Deploy on Netlify
New site from this repo, **Base directory: `crm`**. Build command and publish directory come from
`crm/netlify.toml`. For the team database, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
as environment variables (see TEAM-SETUP.md).
