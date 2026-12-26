-- Routemark accounts. Applied to the live Supabase project (Seoul) on 2026-12-26 (migration quest_accounts).
-- Each person can read and add only their own rows (Row Level Security).

create table if not exists public.quest_visits (
  user_id    uuid not null references auth.users(id) on delete cascade,
  area       text not null,  -- site region slug, e.g. 'south-jeolla'
  course_id  text not null,
  step_id    text not null,
  stamped_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id, step_id)
);

create table if not exists public.quest_finishes (
  user_id      uuid not null references auth.users(id) on delete cascade,
  area         text not null,
  course_id    text not null,
  serial       text not null,
  home_country text,          -- chosen by the visitor, e.g. 'KR', 'US'; for statistics only
  finished_at  timestamptz not null,
  created_at   timestamptz not null default now(),
  primary key (user_id, course_id)
);

alter table public.quest_visits   enable row level security;
alter table public.quest_finishes enable row level security;

-- New Supabase projects don't grant table access to signed-in users automatically.
grant select, insert on public.quest_visits   to authenticated;
grant select, insert on public.quest_finishes to authenticated;
-- Some projects grant everything to anon/authenticated by default; keep only what's needed.
revoke all on public.quest_visits, public.quest_finishes from anon;
revoke update, delete, truncate, references, trigger on public.quest_visits, public.quest_finishes from authenticated;

create policy "own visits: read"   on public.quest_visits   for select to authenticated using ((select auth.uid()) = user_id);
create policy "own visits: add"    on public.quest_visits   for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own finishes: read" on public.quest_finishes for select to authenticated using ((select auth.uid()) = user_id);
create policy "own finishes: add"  on public.quest_finishes for insert to authenticated with check ((select auth.uid()) = user_id);

-- Lets a signed-in person delete their own account and all its rows.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Planned later (not created yet), so nothing above has to change:
--   regional_malls(id, area, name, url, commission_rate, active)       -- each local-government shop that joins
--   outbound_clicks(id uuid, user_id null, area, mall_id, target_url, clicked_at)
--        the id is passed to the mall as a tracking parameter; works for signed-out visitors too
--   mall_orders(id, mall_id, click_id, order_ref, amount_krw, commission_krw, status, reported_at)
--        filled from the mall's report or webhook, matched by click_id
-- Everything joins on auth.users.id (people) and area (the same region slugs as routemark.kr/<area>/).
