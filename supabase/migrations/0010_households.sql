-- Heads Up Home: household sharing (Premium).
--
-- A household is a small group (up to 6 people) who share their cupboards: everyone sees the
-- items everyone adds, and gets recall alerts about them on their own phone. Each person keeps
-- their own categories and allergens. Someone with Premium starts a household and shares its
-- 6-character code; anyone with the app can join with it. Members get Premium while the person
-- who started it has Premium.
--
-- Nobody can read or change the household tables directly: everything goes through the
-- functions below, which only ever act for the person calling them.
--
-- Safe to run more than once.

create table if not exists public.households (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  owner_id           uuid not null unique references auth.users(id) on delete cascade,
  premium            boolean not null default false,
  premium_checked_at timestamptz,
  created_at         timestamptz not null default now()
);

create table if not exists public.household_members (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 30),
  joined_at    timestamptz not null default now()
);

create index if not exists household_members_household_idx on public.household_members (household_id);

alter table public.households        enable row level security;
alter table public.household_members enable row level security;
-- (No policies on purpose: only the functions below and the server can use these tables.)

-- ───────────── Who is in my household ─────────────

-- Everyone in the caller's household, including the caller (nothing if they aren't in one).
create or replace function public.my_household_user_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select m2.user_id
  from public.household_members m1
  join public.household_members m2 on m2.household_id = m1.household_id
  where m1.user_id = auth.uid();
$$;

-- Members can see each other's cupboard items (read only; each person changes only their own).
drop policy if exists "household cupboard read" on public.cupboard_items;
create policy "household cupboard read" on public.cupboard_items
  for select using (user_id in (select public.my_household_user_ids()));

-- ───────────── Starting, joining and leaving ─────────────

create or replace function public.clean_member_name(p text)
returns text
language sql immutable set search_path = public
as $$
  select left(nullif(btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g')), ''), 30);
$$;

-- Starts a household with the caller in charge. Returns its join code.
create or replace function public.create_household(p_name text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no 0/O or 1/I, which look alike
  new_code text;
  hid uuid;
begin
  if me is null then raise exception 'not-signed-in'; end if;
  if exists (select 1 from public.household_members where user_id = me) then raise exception 'already-in-household'; end if;
  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 6);
    exit when not exists (select 1 from public.households where code = new_code);
  end loop;
  insert into public.households (code, owner_id) values (new_code, me) returning id into hid;
  insert into public.household_members (user_id, household_id, name)
    values (me, hid, coalesce(public.clean_member_name(p_name), 'Me'));
  return new_code;
end;
$$;

-- Joins a household with its code. Spaces, dashes and lower case are fine.
create or replace function public.join_household(p_code text, p_name text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
  clean_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  hid uuid;
begin
  if me is null then raise exception 'not-signed-in'; end if;
  select id into hid from public.households where code = clean_code;
  if hid is null then raise exception 'code-not-found'; end if;
  if exists (select 1 from public.household_members where user_id = me and household_id = hid) then return; end if;
  if exists (select 1 from public.household_members where user_id = me) then raise exception 'already-in-household'; end if;
  if (select count(*) from public.household_members where household_id = hid) >= 6 then raise exception 'household-full'; end if;
  insert into public.household_members (user_id, household_id, name)
    values (me, hid, coalesce(public.clean_member_name(p_name), 'Someone'));
end;
$$;

-- Leaves the household. If the person who started it leaves, it closes for everyone.
create or replace function public.leave_household()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.households where owner_id = auth.uid()) then
    delete from public.households where owner_id = auth.uid();
  else
    delete from public.household_members where user_id = auth.uid();
  end if;
end;
$$;

-- The person who started the household can remove someone from it.
create or replace function public.remove_household_member(p_user_id uuid)
returns void
language sql security definer set search_path = public
as $$
  delete from public.household_members m
  using public.households h
  where m.household_id = h.id and h.owner_id = auth.uid()
    and m.user_id = p_user_id and p_user_id <> auth.uid();
$$;

-- Changes the caller's name as their household sees it.
create or replace function public.set_member_name(p_name text)
returns void
language sql security definer set search_path = public
as $$
  update public.household_members
     set name = coalesce(public.clean_member_name(p_name), name)
   where user_id = auth.uid();
$$;

-- The app of the person who started the household says whether they have Premium.
create or replace function public.set_household_premium(p_premium boolean)
returns void
language sql security definer set search_path = public
as $$
  update public.households
     set premium = coalesce(p_premium, false), premium_checked_at = now()
   where owner_id = auth.uid();
$$;

-- The caller's household: its code, whether it has Premium, and who's in it. Null if none.
create or replace function public.my_household()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'code', h.code,
    'isOwner', h.owner_id = auth.uid(),
    'premium', h.premium,
    'members', (
      select json_agg(json_build_object(
        'userId', m.user_id, 'name', m.name,
        'isOwner', m.user_id = h.owner_id, 'isMe', m.user_id = auth.uid()
      ) order by m.joined_at)
      from public.household_members m where m.household_id = h.id
    )
  )
  from public.household_members me
  join public.households h on h.id = me.household_id
  where me.user_id = auth.uid();
$$;

revoke all on function public.my_household_user_ids()           from public, anon;
revoke all on function public.create_household(text)             from public, anon;
revoke all on function public.join_household(text, text)         from public, anon;
revoke all on function public.leave_household()                  from public, anon;
revoke all on function public.remove_household_member(uuid)      from public, anon;
revoke all on function public.set_member_name(text)              from public, anon;
revoke all on function public.set_household_premium(boolean)     from public, anon;
revoke all on function public.my_household()                     from public, anon;
grant execute on function public.my_household_user_ids()          to authenticated;
grant execute on function public.create_household(text)           to authenticated;
grant execute on function public.join_household(text, text)       to authenticated;
grant execute on function public.leave_household()                to authenticated;
grant execute on function public.remove_household_member(uuid)    to authenticated;
grant execute on function public.set_member_name(text)            to authenticated;
grant execute on function public.set_household_premium(boolean)   to authenticated;
grant execute on function public.my_household()                   to authenticated;

-- ───────────── Alerts for shared cupboards ─────────────
-- Same as before, but a matching item is returned once for each person in its owner's
-- household, so everyone who shares the cupboard gets the alert.
create or replace function public.cupboard_candidates(p_recall_id text)
returns setof public.cupboard_items
language sql stable security definer set search_path = public, extensions
as $$
  with r as (
    select
      lower(rc.title || ' ' || coalesce(string_agg(rp.name, ' '), '') || ' ' || array_to_string(rc.businesses, ' ')) as txt,
      coalesce(array_agg(ltrim(rp.barcode, '0')) filter (where rp.barcode is not null), '{}') as codes
    from public.recalls rc
    left join public.recall_products rp on rp.recall_id = rc.id
    where rc.id = p_recall_id
    group by rc.id
  ),
  hits as (
    select ci.*
    from public.cupboard_items ci, r
    where not (p_recall_id = any (ci.dismissed_recalls))
      and (
        (ci.barcode is not null and ltrim(ci.barcode, '0') = any (r.codes))
        or word_similarity(lower(ci.name), r.txt) > 0.4
        or (ci.brand is not null and length(ci.brand) >= 3 and position(lower(ci.brand) in r.txt) > 0)
      )
  )
  select h.id, coalesce(m2.user_id, h.user_id) as user_id, h.name, h.brand, h.barcode,
         h.added_via, h.dismissed_recalls, h.created_at
  from hits h
  left join public.household_members m1 on m1.user_id = h.user_id
  left join public.household_members m2 on m2.household_id = m1.household_id;
$$;

-- This function can see everyone's cupboard, so only the server may call it.
revoke execute on function public.cupboard_candidates(text) from public, anon, authenticated;
grant execute on function public.cupboard_candidates(text) to service_role;

-- Shows it worked (0 households on the first run).
select count(*) as households from public.households;
