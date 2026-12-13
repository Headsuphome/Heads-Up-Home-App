-- Minimal stand-ins for Supabase (auth schema, roles, the tables 0010 builds on), so
-- 0010_households.sql can be checked in a plain scratch Postgres.
\set ON_ERROR_STOP on
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
create schema if not exists extensions;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
create extension if not exists pg_trgm;
create table if not exists public.recalls (id text primary key, title text not null, businesses text[] not null default '{}');
create table if not exists public.recall_products (recall_id text references public.recalls(id), name text, barcode text);
create table if not exists public.cupboard_items (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, brand text, barcode text,
  added_via text not null default 'manual',
  dismissed_recalls text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.cupboard_items enable row level security;
drop policy if exists "own cupboard" on public.cupboard_items;
create policy "own cupboard" on public.cupboard_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.cupboard_items to authenticated;
