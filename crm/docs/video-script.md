# Grime Book: 45-second launch film

**File:** [`grime-book-45s.mp4`](grime-book-45s.mp4) (1920×1080, 30 fps, 45.0 s, stereo AAC, about −14.5 LUFS)
**Voice:** ElevenLabs "Graham – Deep Commercial Narrator", model eleven_v4: one take for the script, plus separate takes for the opening line and the tour line
**Music:** ElevenLabs Music (eleven_music_v2_5), 46 s instrumental, dark minimal grime / UK garage at 140 BPM.
The music dips under the voice (sidechain compression) and fades out over the last 2.4 s.
**Footage:** real screen recordings of the app, made with Playwright:
- phone scenes on an iPhone 13 viewport;
- desktop scenes at 1440×900;
- the offline scene runs in team mode against a local Supabase.

Nothing on screen is mocked.

## Script and cut

| Time | Scene | On screen | Voiceover |
|---|---|---|---|
| 0.0–3.6 | Cold open | "Your tours, made **easy.**" | Your tours, made easy. |
| 3.6–8.4 | Logo | App icon, "Grime Book", "The contact book for American Grime." | Meet Grime Book. The contact book for American Grime. |
| 8.4–13.4 | Scan (phone) | The live scanner reads a business card. Quick add opens, the contact is saved and their profile appears. Caption: "Scan a card. / It reads itself." | Point your camera at a business card. It reads itself. Done. |
| 13.4–17.3 | Today (phone) | Deadlines, next show, who to call. Caption: "Today. / What needs you, first." | Open the app, and Today shows exactly what needs you. |
| 17.3–25.0 | Search (desktop) | The ⌘K palette is searched for "vegas", "nevada", "hip hop" and "hip-hop", with chips for each. Caption: "Search the way you talk… It just knows." | Search the way you talk. Vegas. Nevada. Hip hop… or hip-hop. It just knows. |
| 25.0–32.3 | Tour (desktop) | The tour map, then "Where can we add shows?", then contacts near each stop, then an outreach set to confirmed. Caption: "Plan the tour. / Every promoter, venue and home-stay within 80 miles." | Plan a tour, and it finds every promoter, venue and home-stay within eighty miles. Even on your nights off. |
| 32.3–37.6 | Offline (phone, team mode) | The signal drops and a note is added. "Offline · 1 change waiting" shows, then the note syncs. Caption: "No signal? / Keep working. / Your team stays in sync." | Offline at the venue? Keep working. Your whole team stays in sync. |
| 37.6–45.0 | End card | "Grime Book." / "Every contact. Every city. One book." / "by American Grime", then a fade to black. | Grime Book. Every contact. Every city. One book. |

## Rebuilding
The film was made from scripts in a scratch folder:
- recording: Playwright;
- captions and device frames: HTML rendered frame by frame;
- compositing and mix: ffmpeg.

To change a line, generate a new voiceover take. Then re-cut the voice segments at the word timings ElevenLabs returns.
