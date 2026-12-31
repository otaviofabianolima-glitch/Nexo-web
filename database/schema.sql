-- NEXO database schema (Supabase / PostgreSQL)
-- Safe for a fresh project. Uses RLS; never expose service_role in browser code.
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
  country text check (country is null or char_length(country) <= 80),
  status text not null default 'published' check (status in ('published','closed','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts add column if not exists country text check (country is null or char_length(country) <= 80);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_no_self check (blocker_id <> blocked_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete set null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint messages_no_self check (sender_id <> recipient_id)
);

create index if not exists posts_feed_idx on public.posts(status, created_at desc);
create index if not exists posts_category_idx on public.posts(category, created_at desc);
create index if not exists posts_author_idx on public.posts(author_id);
create index if not exists reports_status_idx on public.reports(status, created_at desc);
create index if not exists messages_sender_idx on public.messages(sender_id, created_at desc);
create index if not exists messages_recipient_idx on public.messages(recipient_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.messages enable row level security;

-- Explicit least-privilege grants. RLS policies below remain the row-level authority.
revoke all on table public.profiles, public.posts, public.reports, public.blocks, public.messages from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select (id, display_name) on table public.profiles to authenticated;
grant select on table public.posts to anon, authenticated;
grant insert, update, delete on table public.posts to authenticated;
grant select, insert, update on table public.reports to authenticated;
grant select, insert, delete on table public.blocks to authenticated;
grant select, insert on table public.messages to authenticated;

-- Create a minimal profile when a new auth user signs up.
create or replace function public.nexo_create_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (
    new.id,
    case
      when char_length(trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''))) between 2 and 60
        then left(trim(new.raw_user_meta_data ->> 'display_name'), 60)
      when char_length(split_part(coalesce(new.email, ''), '@', 1)) between 2 and 60
        then left(split_part(new.email, '@', 1), 60)
      else 'Membro NEXO'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.nexo_create_profile() from public;

drop trigger if exists nexo_auth_user_profile on auth.users;
create trigger nexo_auth_user_profile
after insert on auth.users
for each row execute function public.nexo_create_profile();

-- Public profile names only; no email or phone is exposed by this table.
drop policy if exists "Profiles are readable by everyone" on public.profiles;
create policy "Profiles are readable by everyone" on public.profiles for select using (true);
drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles for update to authenticated
using (auth.uid() = id) with check (auth.uid() = id);

-- Expose only the public display name and account id to signed-in participants.
revoke select on table public.profiles from anon, authenticated;
grant select (id, display_name) on table public.profiles to authenticated;

-- Posts are public; only their author or an admin can modify them.
drop policy if exists "Published posts are publicly readable" on public.posts;
create policy "Published posts are publicly readable" on public.posts for select
using (status = 'published' or auth.uid() = author_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Signed-in users create posts as themselves" on public.posts;
create policy "Signed-in users create posts as themselves" on public.posts for insert to authenticated
with check (auth.uid() = author_id);
drop policy if exists "Authors update their own posts" on public.posts;
create policy "Authors update their own posts" on public.posts for update to authenticated
using (auth.uid() = author_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (auth.uid() = author_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Authors delete their own posts" on public.posts;
create policy "Authors delete their own posts" on public.posts for delete to authenticated
using (auth.uid() = author_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- A user can submit a report and read their own reports. Admin role is assigned only server-side.
drop policy if exists "Signed-in users can submit reports" on public.reports;
create policy "Signed-in users can submit reports" on public.reports for insert to authenticated
with check (auth.uid() = reporter_id and exists (
  select 1 from public.posts p where p.id = post_id and p.author_id <> auth.uid()
));
drop policy if exists "Users can read only their own reports" on public.reports;
create policy "Users can read only their own reports" on public.reports for select to authenticated
using (auth.uid() = reporter_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins update reports" on public.reports;
create policy "Admins update reports" on public.reports for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Blocks are private to the person who created them.
drop policy if exists "Users read their own blocks" on public.blocks;
create policy "Users read their own blocks" on public.blocks for select to authenticated using (auth.uid() = blocker_id);
drop policy if exists "Users create their own blocks" on public.blocks;
create policy "Users create their own blocks" on public.blocks for insert to authenticated with check (auth.uid() = blocker_id);
drop policy if exists "Users remove their own blocks" on public.blocks;
create policy "Users remove their own blocks" on public.blocks for delete to authenticated using (auth.uid() = blocker_id);

-- Private messages: only sender and recipient can read. New messages are rejected if either side blocked the other.
drop policy if exists "Participants read their messages" on public.messages;
create policy "Participants read their messages" on public.messages for select to authenticated
using (auth.uid() = sender_id or auth.uid() = recipient_id);
drop policy if exists "Users send messages to post authors" on public.messages;
create policy "Users send messages to post authors" on public.messages for insert to authenticated
with check (
  auth.uid() = sender_id
  and sender_id <> recipient_id
  and exists (select 1 from public.posts p where p.id = post_id and p.author_id = recipient_id and p.status = 'published')
);

-- Check both directions in a trigger. Trigger functions are not exposed as client RPCs.
create or replace function public.nexo_check_message_block()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = new.sender_id and b.blocked_id = new.recipient_id)
       or (b.blocker_id = new.recipient_id and b.blocked_id = new.sender_id)
  ) then
    raise exception 'NEXO_BLOCKED: messages between these accounts are disabled';
  end if;
  return new;
end;
$$;
revoke all on function public.nexo_check_message_block() from public;
drop trigger if exists nexo_prevent_blocked_message on public.messages;
create trigger nexo_prevent_blocked_message
before insert on public.messages
for each row execute function public.nexo_check_message_block();

-- No public policy can read or modify blocks/messages. No public policy can view reports.
