-- American Grime CRM: shared team database.
-- Run this once in your Supabase project (SQL Editor -> paste -> Run),
-- then add the first admin (see the bottom of this file).

-- ---------- team ----------
create table if not exists public.team_members (
  email      text primary key check (email = lower(email)),
  role       text not null default 'member' check (role in ('admin', 'member')),
  added_at   timestamptz not null default now(),
  added_by   text
);

create or replace function public.current_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.is_team_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where email = public.current_email())
$$;

create or replace function public.is_team_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where email = public.current_email() and role = 'admin')
$$;

alter table public.team_members enable row level security;

drop policy if exists "members see the team, others see only themselves" on public.team_members;
create policy "members see the team, others see only themselves" on public.team_members
  for select to authenticated using (public.is_team_member() or email = public.current_email());

drop policy if exists "admins add members" on public.team_members;
create policy "admins add members" on public.team_members
  for insert to authenticated with check (public.is_team_admin());

drop policy if exists "admins change members" on public.team_members;
create policy "admins change members" on public.team_members
  for update to authenticated using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists "admins remove members" on public.team_members;
create policy "admins remove members" on public.team_members
  for delete to authenticated using (public.is_team_admin() and email <> public.current_email());

-- ---------- records: each contact / tour is one JSON document ----------
create or replace function public.touch_record() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  new.updated_by := public.current_email();
  return new;
end $$;

create table if not exists public.contacts (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default clock_timestamp(),
  updated_by text
);

create table if not exists public.tours (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default clock_timestamp(),
  updated_by text
);

create table if not exists public.media (
  id         text primary key,
  name       text,
  mime       text,
  kind       text,
  size       bigint,
  updated_at timestamptz not null default clock_timestamp(),
  updated_by text
);

do $$
declare t text;
begin
  foreach t in array array['contacts', 'tours', 'media'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before insert or update on public.%I for each row execute function public.touch_record()', t);
    execute format('drop policy if exists "team only" on public.%I', t);
    execute format('create policy "team only" on public.%I for all to authenticated using (public.is_team_member()) with check (public.is_team_member())', t);
  end loop;
end $$;

-- live updates for everyone on the team
do $$
declare t text;
begin
  foreach t in array array['contacts', 'tours', 'media'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- file storage for photos, videos and card scans ----------
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

drop policy if exists "team reads media" on storage.objects;
create policy "team reads media" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_team_member());

drop policy if exists "team uploads media" on storage.objects;
create policy "team uploads media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_team_member());

drop policy if exists "team updates media" on storage.objects;
create policy "team updates media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_team_member());

drop policy if exists "team deletes media" on storage.objects;
create policy "team deletes media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_team_member());

-- ---------- first admin ----------
-- Replace the email with yours and run this line once:
-- insert into public.team_members (email, role) values ('you@example.com', 'admin');
