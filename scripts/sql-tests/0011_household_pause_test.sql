-- Run after 0010_setup.sql, 0010_households.sql and 0011_household_pause.sql in a scratch database.
-- Time passing is faked by moving paid_until back. Fails (ON_ERROR_STOP) if any check is wrong.
\set ON_ERROR_STOP on
\set owner    '11111111-1111-1111-1111-111111111111'
\set sam      '22222222-2222-2222-2222-222222222222'
\set stranger '33333333-3333-3333-3333-333333333333'
insert into auth.users values (:'owner'), (:'sam'), (:'stranger');
insert into public.recalls values ('r1', 'Acme recalls Acme Baby Monitor', '{Acme}');
insert into public.cupboard_items (user_id, name, brand) values
  (:'owner', 'Baby monitor', 'Acme'), (:'owner', 'Kettle', null), (:'sam', 'Toaster', null),
  (:'stranger', 'Baby monitor', 'Acme');

create function pg_temp.expect(ok boolean, what text) returns text language plpgsql as $$
begin if not ok then raise exception 'FAILED: %', what; end if; return 'ok: ' || what; end $$;
grant execute on all functions in schema pg_temp to authenticated;
-- How the household looks to whoever is signed in.
create function pg_temp.h() returns json language sql as $$ select public.my_household() $$;
grant execute on function pg_temp.h() to authenticated;

set role authenticated;

-- Starting a household: sharing straight away, no end date.
set request.jwt.claim.sub = :'owner';
select public.create_household('Connor') as code \gset
select pg_temp.expect((pg_temp.h() ->> 'sharing')::boolean and (pg_temp.h() ->> 'premium')::boolean, 'new household shares');
select pg_temp.expect(pg_temp.h() ->> 'endsAt' is null, 'no end date while Premium is on');
set request.jwt.claim.sub = :'sam';
select public.join_household(:'code', 'Sam');
select pg_temp.expect((select count(*) from public.cupboard_items) = 3, 'Sam sees the owner''s 2 items and his own');

-- The owner's Premium ends: 7 days' warning, still sharing.
set request.jwt.claim.sub = :'owner';
select public.set_household_premium(false);
set request.jwt.claim.sub = :'sam';
select pg_temp.expect((pg_temp.h() ->> 'sharing')::boolean, 'still sharing in the warning week');
select pg_temp.expect((pg_temp.h() ->> 'premium')::boolean, 'Sam keeps Premium in the warning week');
select pg_temp.expect((pg_temp.h() ->> 'endsAt')::timestamptz between now() + interval '6 days 23 hours' and now() + interval '7 days 1 minute', 'sharing ends in 7 days');
select pg_temp.expect((select count(*) from public.cupboard_items) = 3, 'Sam still sees shared items in the warning week');

-- Saying "no Premium" again two days later doesn't move the date.
reset role;
update public.households set paid_until = now() - interval '2 days';
set role authenticated;
set request.jwt.claim.sub = :'owner';
select public.set_household_premium(false);
select pg_temp.expect((pg_temp.h() ->> 'endsAt')::timestamptz < now() + interval '5 days 1 minute', 'end date stays put');

-- 8 days after Premium ended: paused.
reset role;
update public.households set paid_until = now() - interval '8 days';
set role authenticated;
set request.jwt.claim.sub = :'sam';
select pg_temp.expect(not (pg_temp.h() ->> 'sharing')::boolean, 'sharing has paused');
select pg_temp.expect(not (pg_temp.h() ->> 'premium')::boolean, 'Sam no longer gets Premium');
select pg_temp.expect((pg_temp.h() ->> 'endsAt')::timestamptz < now(), 'end date is in the past');
select pg_temp.expect(json_array_length(pg_temp.h() -> 'members') = 2, 'still in the household');
select pg_temp.expect((select count(*) from public.cupboard_items) = 1, 'Sam sees only his own item');
set request.jwt.claim.sub = :'owner';
select pg_temp.expect((select count(*) from public.cupboard_items) = 2, 'owner sees only their own items');
reset role;
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1') where user_id = :'sam') = 0, 'Sam isn''t alerted about the owner''s monitor');
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1') where user_id = :'owner') = 1, 'owner is still alerted about their own monitor');
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1')) = 2, 'stranger still alerted too');

-- Renewing switches it straight back on.
set role authenticated;
set request.jwt.claim.sub = :'owner';
select public.set_household_premium(true);
set request.jwt.claim.sub = :'sam';
select pg_temp.expect((pg_temp.h() ->> 'sharing')::boolean and pg_temp.h() ->> 'endsAt' is null, 'sharing back on after renewing');
select pg_temp.expect((select count(*) from public.cupboard_items) = 3, 'Sam sees shared items again');
reset role;
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1') where user_id = :'sam') = 1, 'Sam alerted again');

-- Not confirmed for over 30 days (owner hasn't opened the app): the warning starts by itself.
update public.households set paid_until = now() - interval '1 day';
set role authenticated;
set request.jwt.claim.sub = :'sam';
select pg_temp.expect((pg_temp.h() ->> 'sharing')::boolean and pg_temp.h() ->> 'endsAt' is not null, 'unconfirmed Premium starts the warning');

-- Only the owner's phone can confirm Premium.
select public.set_household_premium(true);
select pg_temp.expect(pg_temp.h() ->> 'endsAt' is not null, 'Sam can''t confirm Premium');

-- Households from before this update get 30 days from their last Premium check.
reset role;
update public.households set paid_until = null, premium = true, premium_checked_at = now() - interval '10 days';
\ir ../../supabase/migrations/0011_household_pause.sql
select pg_temp.expect((select paid_until between now() + interval '19 days 23 hours' and now() + interval '20 days 1 minute' from public.households), 'older household gets 30 days from its last check');
select 'ALL HOUSEHOLD PAUSE CHECKS PASSED' as result;
