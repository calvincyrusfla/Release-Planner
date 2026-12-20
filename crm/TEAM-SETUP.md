# Setting up the shared team database

Grime Book works on its own in one browser. To give the whole American Grime team one shared,
live contact book, connect it to a free [Supabase](https://supabase.com) project. One person does
this once, in about 10 minutes.

## 1. Create the project
1. Sign up at supabase.com and click **New project**. Pick a name (e.g. `american-grime-crm`),
   a strong database password (save it somewhere safe) and the region closest to you.
2. Wait a minute for it to finish setting up.

## 2. Create the tables and security rules
1. In the project, open **SQL Editor** → **New query**.
2. Paste the whole of [`supabase/migrations/20261219000000_team_crm.sql`](supabase/migrations/20261219000000_team_crm.sql)
   and click **Run**.
3. In another new query, paste the whole of
   [`supabase/migrations/20261220000000_saved_lists.sql`](supabase/migrations/20261220000000_saved_lists.sql)
   and click **Run**. It adds the table for shared saved searches. If your team database was set up
   before this file existed, run just this one; the first file doesn't need running again.
4. Make yourself the first admin. Run this in a new query, with your own email:
   ```sql
   insert into public.team_members (email, role) values ('you@yourlabel.com', 'admin');
   ```

## 3. Let teammates sign in with email and password
Open **Authentication** → **Sign In / Providers** → **Email**:
- keep **Email** enabled
- turn **Confirm email** **off**, then save.

Why: Supabase's built-in email sender is only meant for testing and is heavily rate-limited, so
confirmation emails may never arrive. Turning confirmation off is safe here: anyone can create
an account, but they see nothing until an admin adds their email to the team.
(If you set up your own email sender under **Authentication → Emails → SMTP**, you can leave
confirmation on.)

## 4. Connect the app
In **Project Settings** → **API Keys** (or **Connect**) copy:
- the **Project URL** (`https://xxxx.supabase.co`)
- the **publishable key** (`sb_publishable_…`), or the legacy **anon** key (`eyJ…`)

These are meant to be public: they let the app reach the database, and the security rules from
step 2 decide what each person can see. **Never use the secret / service_role key in the app.**

Then choose one:
- **Recommended: build them into the site.** In Netlify → Site configuration → Environment
  variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy. Everyone who
  opens the site goes straight to the sign-in screen.
- **Or paste them in the app.** Open **Team & backup** → *Connect the team database*. This saves
  them in that browser only, so each teammate does it once.

## 5. Sign in and add the team
1. Open the app → **Create an account** with the email you made admin in step 2.
2. If you already had contacts saved in that browser, **Team & backup** offers
   *Copy them into the team database*.
3. Under **Team members**, add each teammate's email. They then open the site and
   **Create an account** with that email.

Admins can add, remove and promote members. Members can edit all contacts and tours but can't
change who's on the team.

## Good to know
- **Live updates**: when a teammate adds a contact, a note or a photo, it shows up for everyone
  else without reloading.
- **Editing at the same time**: if two people add notes to the same contact at once, both notes
  are kept. If two people change the same field (say, a phone number) at once, the last save wins.
- **No signal at the venue**: Grime Book keeps the last copy of the team's contacts on each
  phone, so you can still look people up. Changes made offline (a new contact, a note, a tag)
  wait on the phone, with a small "Offline · 2 changes waiting" sign at the top, and are sent
  when the connection comes back. They are merged with teammates' changes made in the meantime,
  so nobody's edit is lost. Install the app first (see the README) so it opens without signal.
- **Saved searches** ("Vegas promoters") are shared with the whole team.
- **Photos and videos** are stored in a private Supabase Storage bucket. Supabase's free plan
  limits the size of each upload and total storage; very long videos are better shared as a link
  (YouTube, Vimeo, Drive) in the contact's Links. Check supabase.com/pricing for current limits.
- **Free projects can be paused** by Supabase after a stretch with no activity. Restore it from the
  Supabase dashboard if that happens; no data is lost. Keep downloading a full backup from
  **Team & backup** now and then anyway.
- Forgotten password: an admin can reset it in Supabase → **Authentication** → **Users**.

## For developers
`supabase/` is a Supabase CLI project. `npx supabase start` runs the whole stack locally in
Docker and applies the migrations; put the printed API URL and publishable key in `.env.local`
(see `.env.example`).
