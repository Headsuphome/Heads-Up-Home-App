-- Heads Up Home: household sharing pauses 7 days after Premium ends.
--
-- A household shares while the person who started it has Premium. Their phone confirms it when
-- the app opens, and each confirmation counts for 30 days. When their Premium ends (or hasn't
-- been confirmed for 30 days), everyone gets 7 days' warning. Then sharing pauses: each person
-- keeps their own cupboard and their own alerts, and nobody gets Premium through the household.
-- Renewing switches it straight back on.
--
-- Needs 0010_households.sql first. Safe to run more than once.

alter table public.households add column if not exists paid_until timestamptz;

-- Households whose Premium was already confirmed get the usual 30 days from that check.
update public.households
   set paid_until = coalesce(premium_checked_at, created_at) + interval '30 days'
 where premium and paid_until is null;

-- Whether a household is sharing: Premium confirmed, or ended less than 7 days ago.
create or replace function public.household_is_sharing(p_paid_until timestamptz)
returns boolean
language sql stable set search_path = public
as $$
  select p_paid_until is not null and p_paid_until + interval '7 days' > now();
$$;

-- Everyone in the caller's household, including the caller, while it is sharing (nothing if
-- they aren't in one, or sharing has paused). Used by the "household cupboard read" policy.
create or replace function public.my_household_user_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select m2.user_id
  from public.household_members m1
  join public.households h on h.id = m1.household_id
  join public.household_members m2 on m2.household_id = m1.household_id
  where m1.user_id = auth.uid() and public.household_is_sharing(h.paid_until);
$$;

-- Starts a household with the caller in charge. Returns its join code. (The app only offers
-- this with Premium, so it starts with the usual 30 days; the app confirms Premium from then on.)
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
  insert into public.households (code, owner_id, premium, premium_checked_at, paid_until)
    values (new_code, me, true, now(), now() + interval '30 days') returning id into hid;
  insert into public.household_members (user_id, household_id, name)
    values (me, hid, coalesce(public.clean_member_name(p_name), 'Me'));
  return new_code;
end;
$$;

-- The app of the person who started the household says whether they have Premium.
-- Yes: good for another 30 days. No: the 7 days' warning starts now (or carries on from when
-- it first started, so saying no again doesn't move the date).
create or replace function public.set_household_premium(p_premium boolean)
returns void
language sql security definer set search_path = public
as $$
  update public.households
     set premium = coalesce(p_premium, false),
         premium_checked_at = now(),
         paid_until = case
           when coalesce(p_premium, false) then now() + interval '30 days'
           when paid_until is null then null
           else least(paid_until, now())
         end
   where owner_id = auth.uid();
$$;

-- The caller's household. Null if none.
--   premium: whether members get Premium through it (true while sharing, warning week included)
--   sharing: whether everyone sees each other's cupboards and gets each other's alerts
--   endsAt:  set once Premium has ended: when sharing stops (or stopped)
create or replace function public.my_household()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'code', h.code,
    'isOwner', h.owner_id = auth.uid(),
    'premium', public.household_is_sharing(h.paid_until),
    'sharing', public.household_is_sharing(h.paid_until),
    'endsAt', case when h.paid_until is null then null
                   when h.paid_until <= now() then h.paid_until + interval '7 days' end,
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

-- Alerts for shared cupboards: a matching item goes to everyone in its owner's household while
-- the household is sharing, and only to its owner once sharing has paused.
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
  left join public.households hh on hh.id = m1.household_id and public.household_is_sharing(hh.paid_until)
  left join public.household_members m2 on m2.household_id = hh.id;
$$;

revoke all on function public.household_is_sharing(timestamptz) from public, anon;
grant execute on function public.household_is_sharing(timestamptz) to authenticated, service_role;
revoke all on function public.my_household_user_ids()  from public, anon;
revoke all on function public.create_household(text)    from public, anon;
revoke all on function public.set_household_premium(boolean) from public, anon;
revoke all on function public.my_household()            from public, anon;
grant execute on function public.my_household_user_ids()  to authenticated;
grant execute on function public.create_household(text)    to authenticated;
grant execute on function public.set_household_premium(boolean) to authenticated;
grant execute on function public.my_household()            to authenticated;
revoke execute on function public.cupboard_candidates(text) from public, anon, authenticated;
grant execute on function public.cupboard_candidates(text) to service_role;

-- Shows it worked: how many households there are, and how many are sharing.
select count(*) as households,
       count(*) filter (where public.household_is_sharing(paid_until)) as sharing
from public.households;
