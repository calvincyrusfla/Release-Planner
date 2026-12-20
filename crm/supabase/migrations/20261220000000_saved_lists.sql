-- Saved searches ("Vegas promoters", "West Coast home stays"), shared by the team.
create table if not exists public.lists (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default clock_timestamp(),
  updated_by text
);
alter table public.lists enable row level security;
drop trigger if exists touch on public.lists;
create trigger touch before insert or update on public.lists for each row execute function public.touch_record();
drop policy if exists "team only" on public.lists;
create policy "team only" on public.lists for all to authenticated
  using (public.is_team_member()) with check (public.is_team_member());
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lists') then
    alter publication supabase_realtime add table public.lists;
  end if;
end $$;
