-- Routemark accounts: paste this whole file into Supabase > SQL Editor > New query > Run.
-- Each person can read and add only their own rows (Row Level Security).

create table if not exists public.quest_visits (
  user_id    uuid not null references auth.users(id) on delete cascade,
  course_id  text not null,
  step_id    text not null,
  stamped_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id, step_id)
);

create table if not exists public.quest_finishes (
  user_id      uuid not null references auth.users(id) on delete cascade,
  course_id    text not null,
  serial       text not null,
  home_country text,          -- chosen by the visitor, e.g. 'KR', 'US'; for statistics only
  finished_at  timestamptz not null,
  created_at   timestamptz not null default now(),
  primary key (user_id, course_id)
);

alter table public.quest_visits   enable row level security;
alter table public.quest_finishes enable row level security;

create policy "own visits: read"   on public.quest_visits   for select using (auth.uid() = user_id);
create policy "own visits: add"    on public.quest_visits   for insert with check (auth.uid() = user_id);
create policy "own finishes: read" on public.quest_finishes for select using (auth.uid() = user_id);
create policy "own finishes: add"  on public.quest_finishes for insert with check (auth.uid() = user_id);

-- Lets a signed-in person delete their own account and all its rows.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
