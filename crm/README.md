# Grime Book

**American Grime's contact book and tour planner.** Artists, promoters, venues and home stays in
one place, ready on your phone at the show. It runs in the browser: no app store, no API key, and
it works with no signal.

![Today screen](docs/today.png)

## Why we use this
Every label has the same problem: the promoter you met in Phoenix is a business card in someone's
jacket, the home stay in Waco is in a group chat from last year, and the EP deadline you agreed
on is in one person's head. Grime Book fixes that.

- **Catch people at the show.** Tap **Scan**, hold a business card in the frame and the phone
  takes the photo itself once the card is sharp. The name, number, email, Instagram and city are
  filled in. Add a line ("wants a March date") and save. About 15 seconds.
- **Know what needs you today.** The first screen answers one question: what's due this week,
  how many days until the next show, and who near that show hasn't been asked yet.
- **Route tours around the people you know.** Add cities and dates and Grime Book shows every
  promoter, venue and home stay within 80 miles, the free nights between shows, and contacts on
  the drive who could fill them. Mark each one *contacted*, *confirmed* or *passed*.
- **See everyone on a map.** The **Map** tab puts every contact on a street map, coloured by
  type. Zoom into a state, city or region and the list beside it shows exactly who's there. Type
  "Nevada" or "vegas" to jump straight to it.
- **Find anyone in a second.** Ctrl/⌘ K from anywhere. "vegas", "nevada" and "las vegas" all
  find the Las Vegas promoter; "hip hop" and "hip-hop" are the same tag. It tells you why each
  person matched.
- **One book for the whole team.** With the team database, everyone sees the same contacts live,
  and nobody's note is lost when two people edit at once.

[Watch the 45-second launch film](docs/grime-book-45s.mp4) (with voiceover and music; [script](docs/video-script.md)), or the [25-second silent demo](docs/demo.mp4): scan a card, save it, see it on the tour.

[![Demo: scanning a card](docs/demo-poster.png)](docs/demo.mp4)

## Put it on your phone
Open the site in Safari (iPhone) or Chrome (Android), then **Share → Add to Home Screen**
(iPhone) or **⋮ → Install app** (Android). It opens full-screen like any other app, starts
without signal, and the Scan button sits in the middle of the tab bar.

## What it does
- **Contacts**: artists, promoters, venues, home stays, agents, press and more. Each profile has a
  photo (or a gradient avatar until you add one), one-tap **Call / Text / Email / Instagram / Maps**
  buttons, phones, emails, socials, links, tags, locations, photos, videos and notes. Edit any
  section in place.
- **Quick add**: the six things you can catch in a loud room (name, type, phone, email,
  Instagram, city) plus a note. **More details** opens the full form. If the person is already
  saved, it says so before you add them twice.
- **Card scanner**: a live camera view with a card-shaped guide that captures automatically when
  the card is in focus and the phone is steady. Text is read on the phone (Tesseract OCR); the
  card photo is kept on the profile. Always check the fields before saving.
- **Notes and history**: log a note, call, text, email or meeting. Profiles show "Last called 3
  days ago by dex". Any note can carry a deadline (e.g. an EP master due 2027-01-05).
- **Deadlines**: overdue, this week, this month and later on the Today screen. Tick them off
  (with Undo), snooze them for a day, a week, a month or to a date, or **Add to calendar**, which
  downloads an .ics file with every open deadline and tour date for Apple, Google or Outlook
  Calendar. The file is a snapshot; download it again after changes, since a site with no server
  can't offer a live calendar subscription.
- **Search everywhere**: Ctrl/⌘ K, or the search button, finds people, tours and actions. Search
  covers name, company, tags, notes, phone and location, including state names and codes, country
  names and nicknames (NYC, LA, Philly, NOLA, ATX, DFW…). **Save this search** keeps it as a chip
  on Contacts and Today, shared with the team in team mode.
- **Contacts list**: cards or a table. In the table, tick contacts to tag them, add a type,
  export them to Excel, merge two, or delete them (with Undo). **Possible duplicates** finds
  contacts with the same email, phone or name, and merges them without losing anything.
- **Map**: every contact with a location, as pins coloured by type that group into numbered
  circles when zoomed out (tap one to zoom in). The list on the right (a pull-up sheet on phones)
  always matches what's on screen. Filter by type or tag, jump to a state or city, and tap a pin
  for the profile or directions. Open it from a profile (**Show on map**), a tour (**View on
  map**) or the contacts list (**Map** keeps your filters). Links like `#/map?type=promoter&place=texas`
  can be shared. If the street map can't load, the pins stay on a plain outline map.
- **Tours**: add stops one at a time or paste a list (`2027-03-01 Austin, TX`). You get a map
  with the route, the radius round each stop and contacts coloured by type; **Where can we add
  shows?** with free days and contacts on the drive; and per-stop outreach status with **Copy
  emails**. A confirmed show gets a little confetti, and a tour with no free nights says "Every
  night's booked".
- **Spreadsheet import** (Contacts → Import spreadsheet): Excel (.xlsx) or CSV. It finds the right
  sheet and header row, guesses each column ("Cell", "IG", "Market", "Follow-up date"…), shows a
  row-by-row preview, merges rows into existing contacts instead of duplicating them, never
  overwrites, tags each import and can undo it in one click. There's a ready-made template.
- **First run**: a three-step welcome (scan a card, bring your sheet, plan a tour) and an optional
  sample promoter, home stay and tour, all tagged `sample` so they're easy to delete.
- **Made for dark rooms**: big tap targets, the main actions at the bottom of the screen on
  phones, a short buzz on save (Android), and a **High contrast** switch on Team & backup.
  Animations are switched off when the phone's *Reduce motion* setting is on.
- **Backup**: download everything (photos and videos included) as one file, import it on another
  device, or export contacts to Excel or CSV.

## Where the data lives
Two modes:
- **This device only** (default): the browser's own storage. Different browsers or computers do
  not share data; move it with Team & backup → download / import.
- **Team database**: a shared Supabase project. Everyone signs in, only emails on the team list
  can see anything, changes appear for everyone live, and phones keep working offline and sync
  later. Setup: [TEAM-SETUP.md](TEAM-SETUP.md).

Either way, download a full backup now and then.

## How locations work
Cities are matched against a built-in list of ~38,000 places from [GeoNames](https://www.geonames.org/)
(CC BY 4.0): every US and Canadian place with 1,000+ people, and every other city with 15,000+.
Distances are straight-line ("as the crow flies") from city centre to city centre, so a contact
in a small town not on the list should be given the nearest listed town. Map outlines come from
[Natural Earth](https://www.naturalearthdata.com/) via the `world-atlas` and `us-atlas` packages
(public domain). The Map tab's street map is [OpenFreeMap](https://openfreemap.org/) (free, no
key) with © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors data.

## Commands
```bash
npm install
npm run dev       # http://localhost:5173 (builds the city list and OCR files first)
npm test          # unit tests
npm run build     # production build in dist/
```

## Deploy on Netlify
New site from this repo, **Base directory: `crm`**. The build command and publish directory come
from `crm/netlify.toml`. For the team database, add `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` as environment variables (see TEAM-SETUP.md).
