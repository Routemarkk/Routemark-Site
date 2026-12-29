-- Routemark reviews (trip reviews for a region, and reviews of the site itself).
-- Applied to the live Supabase project (Seoul) on 2026-12-29 (migration reviews). my_reviews() is SECURITY DEFINER on purpose (returns only auth.uid() rows; advisor WARN accepted).
-- Rules: only signed-in people can write; a review is public only after it is approved;
-- people never see who wrote a review, only the nickname they chose.

create table if not exists public.reviews (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind          text not null check (kind in ('trip','site')),
  area          text,                       -- site region slug for trip reviews, e.g. 'south-jeolla'; null for site reviews
  rating        smallint not null check (rating between 1 and 5),
  body          text not null check (char_length(btrim(body)) between 20 and 1000),
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 30),
  lang          text not null default 'en' check (lang in ('en','ko')),
  visited_month date check (visited_month is null or (visited_month >= '2000-01-01' and visited_month <= now() + interval '1 day')),
  verified      boolean not null default false,  -- set by the server: the writer finished a Routemark Quest in this region
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at    timestamptz not null default now(),
  approved_at   timestamptz,
  constraint reviews_area_ok check ((kind = 'trip' and area ~ '^[a-z0-9-]{1,40}$') or (kind = 'site' and area is null))
);

-- One trip review per person per region, one site review per person (they can delete and write again).
create unique index if not exists reviews_one_per_place on public.reviews (user_id, kind, coalesce(area, ''));
create index if not exists reviews_public on public.reviews (status, kind, area, created_at desc);

-- The server fills in who wrote it, the Quest badge and the status; writers can't set them.
create or replace function public.reviews_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := auth.uid();
  if new.user_id is null then raise exception 'sign in first'; end if;
  if (select count(*) from public.reviews r where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 3 then
    raise exception 'too many reviews today';
  end if;
  new.status := 'pending';
  new.approved_at := null;
  new.created_at := now();
  new.body := btrim(new.body);
  new.display_name := btrim(new.display_name);
  new.verified := new.kind = 'trip' and exists (
    select 1 from public.quest_finishes f where f.user_id = new.user_id and f.area = new.area);
  return new;
end $$;
revoke all on function public.reviews_before_insert() from public, anon, authenticated;
drop trigger if exists reviews_before_insert on public.reviews;
create trigger reviews_before_insert before insert on public.reviews for each row execute function public.reviews_before_insert();

-- Stamp approved_at when Routemark approves a review in the dashboard (status -> 'approved').
create or replace function public.reviews_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then new.approved_at := now(); end if;
  if new.status <> 'approved' then new.approved_at := null; end if;
  return new;
end $$;
revoke all on function public.reviews_before_update() from public, anon, authenticated;
drop trigger if exists reviews_before_update on public.reviews;
create trigger reviews_before_update before update on public.reviews for each row execute function public.reviews_before_update();

alter table public.reviews enable row level security;

-- Column-level access: user_id is never readable through the public API.
revoke all on public.reviews from anon, authenticated;
grant select (id, kind, area, rating, body, display_name, lang, visited_month, verified, status, created_at, approved_at)
  on public.reviews to anon, authenticated;
grant insert (kind, area, rating, body, display_name, lang, visited_month) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

create policy "reviews: approved are public" on public.reviews for select to anon, authenticated using (status = 'approved');
create policy "reviews: see my own"           on public.reviews for select to authenticated using ((select auth.uid()) = user_id);
create policy "reviews: write my own"         on public.reviews for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "reviews: delete my own"        on public.reviews for delete to authenticated using ((select auth.uid()) = user_id);

-- Lets a signed-in person list their own reviews (with pending/rejected status) without exposing user_id.
create or replace function public.my_reviews()
returns table (id bigint, kind text, area text, rating smallint, body text, display_name text, verified boolean, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.kind, r.area, r.rating, r.body, r.display_name, r.verified, r.status, r.created_at
  from public.reviews r where r.user_id = auth.uid() order by r.created_at desc;
$$;
revoke all on function public.my_reviews() from public, anon;
grant execute on function public.my_reviews() to authenticated;

-- Approving: in the Supabase dashboard, Table editor > reviews, filter status = pending,
-- read the text, and change status to 'approved' (or 'rejected'). Deleting an account deletes its reviews.
