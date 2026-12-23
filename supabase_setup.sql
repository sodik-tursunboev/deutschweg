-- ============================================================
-- DEUTSCHWEG — complete database setup
-- Safe to run on a new project AND to re-run on an existing one
-- (it never resets the password and keeps all data).
--
-- Security model: the browser never talks to Supabase. Only the Next.js
-- server does, with SUPABASE_SERVICE_ROLE_KEY. The public anon key gets no
-- access to any table or function. Set SUPABASE_SERVICE_ROLE_KEY in the
-- hosting env and deploy BEFORE running this file, or the app loses access.
-- ============================================================

create table if not exists vocabulary (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  meaning text,
  created_at timestamp with time zone default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  text text not null,
  created_at timestamp with time zone default now()
);

create table if not exists practice_sessions (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'session',
  score int,
  total int,
  topic text,
  level text,
  created_at timestamp with time zone default now()
);

create table if not exists mistakes (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  question text not null,
  correct_answer text,
  user_answer text,
  created_at timestamp with time zone default now()
);

-- AI-generated vocabulary topics, saved so they aren't regenerated every time
create table if not exists vocab_topics (
  id uuid primary key default gen_random_uuid(),
  de_title text not null,
  ru_title text not null,
  emoji text default '📘',
  level text default 'A1',
  items text not null,
  created_at timestamp with time zone default now()
);

-- ---------- Lock everything to the server key ----------
-- RLS on with no policies = the anon/authenticated roles can't touch the rows.
-- The service_role key used by the server bypasses RLS.

alter table vocabulary enable row level security;
alter table chat_messages enable row level security;
alter table practice_sessions enable row level security;
alter table mistakes enable row level security;
alter table vocab_topics enable row level security;

drop policy if exists "public access for personal app" on vocabulary;
drop policy if exists "public access for personal app" on chat_messages;
drop policy if exists "public access for personal app" on practice_sessions;
drop policy if exists "public access for personal app" on mistakes;
drop policy if exists "public access for personal app" on vocab_topics;

revoke all on vocabulary, chat_messages, practice_sessions, mistakes, vocab_topics from anon, authenticated;
grant all on vocabulary, chat_messages, practice_sessions, mistakes, vocab_topics to service_role;

create index if not exists practice_sessions_created_at_idx on practice_sessions (created_at desc);
create index if not exists vocabulary_created_at_idx on vocabulary (created_at desc);
create index if not exists chat_messages_created_at_idx on chat_messages (created_at desc);

-- ---------- Login (bcrypt-hashed, server-only) ----------

create extension if not exists pgcrypto with schema extensions;

create table if not exists app_auth (
  id int primary key default 1,
  username text not null,
  password text not null,
  updated_at timestamptz default now()
);

alter table app_auth enable row level security;
drop policy if exists "public access for personal app" on app_auth;
revoke all on app_auth from anon, authenticated;
grant all on app_auth to service_role;

-- First run only: create the login. EDIT the password before running.
-- On re-runs this does nothing, so the current password is kept.
insert into app_auth (id, username, password)
values (1, 'learner', 'ChangeThisPassword123')
on conflict (id) do nothing;

-- Upgrade: hash any password still stored as plain text.
update app_auth
set password = extensions.crypt(password, extensions.gen_salt('bf')), updated_at = now()
where password not like '$2%';

drop function if exists check_login(text, text);
drop function if exists change_login(text, text, text, text);

-- Lockout lives in the database, so it holds across every server instance:
-- 10 wrong passwords in a row lock the login for 15 minutes.
alter table app_auth add column if not exists failed_count int not null default 0;
alter table app_auth add column if not exists locked_until timestamptz;

create function check_login(p_username text, p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare
  ok boolean;
begin
  if exists (select 1 from app_auth where id = 1 and locked_until > now()) then
    return false;
  end if;
  select (username = p_username and password = extensions.crypt(p_password, password)) into ok
  from app_auth where id = 1;
  if coalesce(ok, false) then
    update app_auth set failed_count = 0, locked_until = null where id = 1;
    return true;
  end if;
  update app_auth
  set failed_count = failed_count + 1,
      locked_until = case when failed_count + 1 >= 10 then now() + interval '15 minutes' else locked_until end
  where id = 1;
  update app_auth set failed_count = 0 where id = 1 and failed_count >= 10;
  return false;
end;
$$;

create function change_login(p_current_user text, p_current_pass text, p_new_user text, p_new_pass text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  -- Same lockout as login, so this can't be used to guess the password either.
  if not check_login(p_current_user, p_current_pass) then
    return false;
  end if;
  update app_auth
  set username = p_new_user, password = extensions.crypt(p_new_pass, extensions.gen_salt('bf')), updated_at = now()
  where id = 1;
  return true;
end;
$$;

revoke all on function check_login(text, text) from public, anon, authenticated;
revoke all on function change_login(text, text, text, text) from public, anon, authenticated;
grant execute on function check_login(text, text) to service_role;
grant execute on function change_login(text, text, text, text) to service_role;

-- ---------- Developer-only visit log (written on each successful login) ----------

create table if not exists login_history (
  id uuid primary key default gen_random_uuid(),
  device text, browser text, os text,
  city text, country text, ip text, user_agent text,
  created_at timestamp with time zone default now()
);

alter table login_history enable row level security;
drop policy if exists "insert visits" on login_history;
revoke all on login_history from anon, authenticated;
grant all on login_history to service_role;

create or replace function get_login_history()
returns setof login_history language sql security definer set search_path = public as $$
  select * from login_history order by created_at desc limit 100;
$$;
revoke all on function get_login_history() from public, anon, authenticated;
grant execute on function get_login_history() to service_role;

notify pgrst, 'reload schema';

-- Confirmation: password should start with $2 (hashed).
select username, left(password, 4) as hash_prefix from app_auth where id = 1;
