-- Smart Agri Assistant — Supabase schema
-- Run this once in: Supabase Dashboard -> SQL Editor -> New query -> Run.
-- It is safe to run more than once (idempotent).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one row per auth user)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  district text,
  language text not null default 'English',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add the account status column to older projects that already ran this file.
alter table public.profiles add column if not exists active boolean not null default true;

alter table public.profiles enable row level security;

-- Returns true when the signed-in user is an administrator.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Users may read their own profile; admins may read every profile.
drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- Users may create their own profile row (fallback if the trigger is missing).
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid() and (role = 'user' or public.is_admin()));

-- Users may edit their own profile; admins may edit any profile.
drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Stop a normal user from promoting themselves to admin.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null for the SQL editor / service role, which is allowed to
  -- assign the first administrator. Signed-in users must already be admins.
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only administrators can change account roles.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile whenever someone signs up (Google or email).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for accounts that already existed before this schema.
insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data->>'full_name',
    u.raw_user_meta_data->>'name',
    split_part(u.email, '@', 1)
  ),
  u.raw_user_meta_data->>'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Conversations and messages
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New question',
  crop text,
  stage text,
  region text,
  language text not null default 'English',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_id_idx on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;

drop policy if exists "conversations read own or admin" on public.conversations;
create policy "conversations read own or admin"
  on public.conversations for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "conversations insert own" on public.conversations;
create policy "conversations insert own"
  on public.conversations for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "conversations update own" on public.conversations;
create policy "conversations update own"
  on public.conversations for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "conversations delete own" on public.conversations;
create policy "conversations delete own"
  on public.conversations for delete
  to authenticated
  using (user_id = auth.uid());

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  photo_name text,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_id_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "messages read own or admin" on public.messages;
create policy "messages read own or admin"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "messages insert own" on public.messages;
create policy "messages insert own"
  on public.messages for insert
  to authenticated
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "messages delete own" on public.messages;
create policy "messages delete own"
  on public.messages for delete
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and c.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Knowledge base (managed by admins, readable by farmers)
-- ---------------------------------------------------------------------------
create table if not exists public.knowledge_base (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'Crops',
  title text not null,
  description text,
  content text,
  crop text,
  name_bn text,
  published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.knowledge_base add column if not exists crop text;
alter table public.knowledge_base add column if not exists name_bn text;

alter table public.knowledge_base enable row level security;

drop policy if exists "knowledge read published or admin" on public.knowledge_base;
create policy "knowledge read published or admin"
  on public.knowledge_base for select
  to authenticated
  using (published = true or public.is_admin());

drop policy if exists "knowledge admin insert" on public.knowledge_base;
create policy "knowledge admin insert"
  on public.knowledge_base for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "knowledge admin update" on public.knowledge_base;
create policy "knowledge admin update"
  on public.knowledge_base for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "knowledge admin delete" on public.knowledge_base;
create policy "knowledge admin delete"
  on public.knowledge_base for delete
  to authenticated
  using (public.is_admin());

drop trigger if exists knowledge_set_updated_at on public.knowledge_base;
create trigger knowledge_set_updated_at
  before update on public.knowledge_base
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Diagnoses (leaf photo checks shown on the dashboard and history page)
-- ---------------------------------------------------------------------------
create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  crop text not null,
  result text not null,
  confidence integer not null default 0 check (confidence between 0 and 100),
  summary text,
  see jsonb not null default '[]'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  photo_name text,
  photo_thumb text,
  created_at timestamptz not null default now()
);

alter table public.diagnoses add column if not exists see jsonb not null default '[]'::jsonb;
alter table public.diagnoses add column if not exists actions jsonb not null default '[]'::jsonb;
alter table public.diagnoses add column if not exists photo_thumb text;

alter table public.diagnoses enable row level security;

drop policy if exists "diagnoses read own or admin" on public.diagnoses;
create policy "diagnoses read own or admin"
  on public.diagnoses for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "diagnoses insert own" on public.diagnoses;
create policy "diagnoses insert own"
  on public.diagnoses for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "diagnoses delete own or admin" on public.diagnoses;
create policy "diagnoses delete own or admin"
  on public.diagnoses for delete
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

create index if not exists diagnoses_user_created_idx
  on public.diagnoses (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- AI error log (counts shown on the admin dashboard; no photos are stored)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  crop text,
  message text,
  created_at timestamptz not null default now()
);

create index if not exists ai_errors_created_idx on public.ai_errors (created_at desc);

alter table public.ai_errors enable row level security;

drop policy if exists "ai errors insert own" on public.ai_errors;
create policy "ai errors insert own"
  on public.ai_errors for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "ai errors read own or admin" on public.ai_errors;
create policy "ai errors read own or admin"
  on public.ai_errors for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants (RLS still applies to every row)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.knowledge_base to authenticated;
grant select, insert, update, delete on public.diagnoses to authenticated;
grant select, insert, update, delete on public.ai_errors to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Create the administrator account
-- 1. Supabase Dashboard -> Authentication -> Users -> "Add user".
--    Use the admin email + password and enable "Auto Confirm User".
-- 2. Replace the email below and run this statement to grant admin access.
-- ---------------------------------------------------------------------------
-- update public.profiles
--   set role = 'admin'
--   where lower(email) = lower('admin@example.com');
