-- Run after 0010_setup.sql and 0010_households.sql in a scratch database.
-- Fails (ON_ERROR_STOP) if any check is wrong; prints "ok" lines as it goes.
\set ON_ERROR_STOP on
\set owner   '11111111-1111-1111-1111-111111111111'
\set sam     '22222222-2222-2222-2222-222222222222'
\set stranger '33333333-3333-3333-3333-333333333333'
\set late    '44444444-4444-4444-4444-444444444444'
insert into auth.users values (:'owner'), (:'sam'), (:'stranger'), (:'late');
insert into public.recalls values ('r1', 'Acme recalls Acme Baby Monitor', '{Acme}');
insert into public.cupboard_items (user_id, name, brand) values
  (:'owner', 'Baby monitor', 'Acme'), (:'owner', 'Kettle', null), (:'stranger', 'Baby monitor', 'Acme');

create function pg_temp.expect(ok boolean, what text) returns text language plpgsql as $$
begin if not ok then raise exception 'FAILED: %', what; end if; return 'ok: ' || what; end $$;
create function pg_temp.raises(sql text, message text) returns text language plpgsql as $$
begin
  begin execute sql; exception when others then
    if sqlerrm = message then return 'ok: refused with ' || message; end if;
    raise exception 'FAILED: expected %, got %', message, sqlerrm;
  end;
  raise exception 'FAILED: expected % but it worked', message;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

set role authenticated;

-- The owner starts a household.
set request.jwt.claim.sub = :'owner';
select public.create_household('  Connor  ') as code \gset
select pg_temp.expect(:'code' ~ '^[A-Z2-9]{6}$', 'code looks right');
select pg_temp.expect((public.my_household() ->> 'isOwner')::boolean, 'owner is in charge');
select pg_temp.raises('select public.create_household(''again'')', 'already-in-household');
select public.set_household_premium(true);

-- Sam joins, typing the code in lower case with a space.
set request.jwt.claim.sub = :'sam';
select pg_temp.expect(public.my_household() is null, 'not in a household before joining');
select public.join_household(lower(substr(:'code', 1, 3)) || ' ' || substr(:'code', 4), 'Sam');
select public.join_household(:'code', 'Sam');  -- joining twice is harmless
select pg_temp.expect(json_array_length(public.my_household() -> 'members') = 2, 'two members');
select pg_temp.expect((public.my_household() ->> 'premium')::boolean, 'household has Premium');
select pg_temp.expect((select count(*) from public.cupboard_items) = 2, 'Sam sees the owner''s 2 items');
select pg_temp.expect((select count(*) from public.cupboard_items where user_id = :'stranger') = 0, 'Sam can''t see a stranger''s items');
-- Sam can't change the owner's items.
update public.cupboard_items set name = 'Hacked';
select pg_temp.expect((select count(*) from public.cupboard_items where name = 'Hacked') = 0, 'Sam can''t change shared items');
select public.remove_household_member(:'owner');  -- not in charge: does nothing
select pg_temp.expect(json_array_length(public.my_household() -> 'members') = 2, 'Sam can''t remove anyone');
select public.set_household_premium(false);       -- not in charge: does nothing
select pg_temp.expect((public.my_household() ->> 'premium')::boolean, 'Sam can''t change Premium');

-- A stranger can't see the household or its items, and wrong codes are refused.
set request.jwt.claim.sub = :'stranger';
select pg_temp.expect(public.my_household() is null, 'stranger isn''t in it');
select pg_temp.expect((select count(*) from public.cupboard_items) = 1, 'stranger sees only their own item');
select pg_temp.raises('select public.join_household(''ZZZZZZ'', ''X'')', 'code-not-found');
select pg_temp.raises('select count(*) from public.households', 'permission denied for table households');

-- Alerts go to everyone sharing the cupboard (and the stranger's own item to them alone).
reset role;
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1')) = 3, 'monitor alert: owner, Sam and the stranger');
select pg_temp.expect((select count(*) from public.cupboard_candidates('r1') where user_id = :'sam') = 1, 'Sam is alerted about the shared monitor');
set role authenticated;
select pg_temp.raises('select * from public.cupboard_candidates(''r1'')', 'permission denied for function cupboard_candidates');

-- A household holds 6 people at most.
reset role;
do $$ declare i int; begin
  for i in 1..4 loop insert into auth.users values (('00000000-0000-0000-0000-00000000000' || i)::uuid); end loop;
end $$;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001'; select public.join_household(:'code', 'A');
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002'; select public.join_household(:'code', 'B');
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003'; select public.join_household(:'code', 'C');
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000004'; select public.join_household(:'code', 'D');
set request.jwt.claim.sub = :'late';
select pg_temp.raises(format('select public.join_household(%L, %L)', :'code', 'Late'), 'household-full');

-- The owner removes someone, then Sam leaves, then the owner closes it.
set request.jwt.claim.sub = :'owner';
select public.remove_household_member('00000000-0000-0000-0000-000000000004');
select pg_temp.expect(json_array_length(public.my_household() -> 'members') = 5, 'owner removed one person');
set request.jwt.claim.sub = :'sam';
select public.set_member_name('  Samantha ');
select pg_temp.expect((public.my_household() -> 'members' -> 1 ->> 'name') = 'Samantha', 'Sam renamed');
select public.leave_household();
select pg_temp.expect(public.my_household() is null, 'Sam left');
select pg_temp.expect((select count(*) from public.cupboard_items) = 0, 'Sam no longer sees shared items');
set request.jwt.claim.sub = :'owner';
select public.leave_household();
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select pg_temp.expect(public.my_household() is null, 'closing it removes everyone');
reset role;
select pg_temp.expect((select count(*) from public.households) = 0, 'no households left');
select 'ALL HOUSEHOLD CHECKS PASSED' as result;
