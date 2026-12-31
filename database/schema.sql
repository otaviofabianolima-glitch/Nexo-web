-- NEXO Supabase setup. Run in the Supabase SQL Editor on a new project.
-- Browser clients use only the project's publishable/anon key. Never expose service_role.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  city text check (city is null or char_length(city) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('Ajuda','Oportunidade','Aprendizado','Serviço')),
  title text not null check (char_length(title) between 5 and 75),
  body text not null check (char_length(body) between 10 and 500),
  city text check (city is null or char_length(city) <= 50),
  status text not null default 'published' check (status in ('published','closed','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists posts_feed_idx on public.posts(status, created_at desc);
create index if not exists posts_category_idx on public.posts(category, created_at desc);
create index if not exists posts_author_idx on public.posts(author_id);
create index if not exists reports_status_idx on public.reports(status, created_at desc);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.reports enable row level security;

drop policy if exists "Profiles are readable by everyone" on public.profiles;
create policy "Profiles are readable by everyone" on public.profiles for select using (true);
drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Published posts are publicly readable" on public.posts;
create policy "Published posts are publicly readable" on public.posts for select using (status = 'published' or auth.uid() = author_id);
drop policy if exists "Signed-in users create posts as themselves" on public.posts;
create policy "Signed-in users create posts as themselves" on public.posts for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "Authors update their own posts" on public.posts;
create policy "Authors update their own posts" on public.posts for update to authenticated using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "Authors delete their own posts" on public.posts;
create policy "Authors delete their own posts" on public.posts for delete to authenticated using (auth.uid() = author_id);

drop policy if exists "Signed-in users can submit reports" on public.reports;
create policy "Signed-in users can submit reports" on public.reports for insert to authenticated with check (auth.uid() = reporter_id);
drop policy if exists "Users can read only their own reports" on public.reports;
create policy "Users can read only their own reports" on public.reports for select to authenticated using (auth.uid() = reporter_id);

-- Reports have no public read/update/delete policy. Moderation requires a trusted admin backend.
-- Contact details are deliberately not stored in public posts.
