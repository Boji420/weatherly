-- Weatherly database schema (Supabase / PostgreSQL)
--
-- Recreates the one table the app uses: each user's saved cities.
-- Run it once in a new Supabase project: Dashboard -> SQL Editor ->
-- New query -> paste this file -> Run.
--
-- Login accounts themselves live in Supabase Auth (auth.users), which
-- Supabase manages; this file does not touch them.

create table favorites (
  id uuid primary key default gen_random_uuid(),
  -- The account that saved the city. Deleting the account deletes its
  -- saved cities too (on delete cascade).
  user_id uuid references auth.users on delete cascade not null,
  city_name text not null,
  country text, -- two-letter code, e.g. 'BG'
  lat double precision not null,
  lon double precision not null,
  created_at timestamptz default now(),
  -- The same person cannot save the same city twice. The app reads the
  -- resulting error (Postgres code 23505) as "already saved".
  unique (user_id, city_name, country)
);

-- Row Level Security: with it on, a row is only visible or changeable
-- through a policy below. auth.uid() is the logged-in user making the
-- request, so every user can only ever reach their own rows.
alter table favorites enable row level security;

create policy "users read their own favorites"
  on favorites for select
  using (auth.uid() = user_id);

create policy "users insert their own favorites"
  on favorites for insert
  with check (auth.uid() = user_id);

create policy "users delete their own favorites"
  on favorites for delete
  using (auth.uid() = user_id);

-- There is deliberately no UPDATE policy: the app never edits a saved
-- city (it saves or removes), so updates are refused for everyone.
