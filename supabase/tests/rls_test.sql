-- RLS checks. Run after migrations + seed. Any failure raises and aborts.
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false); end $$;

insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000002', 'other@akshar.test');

do $$
declare n int; demo uuid := '00000000-0000-4000-8000-000000000001'; other uuid := '00000000-0000-4000-8000-000000000002';
begin
  -- trigger made profiles
  select count(*) into n from public.profiles; assert n = 2, 'profiles created by trigger';

  -- demo teacher sees own data
  set local role authenticated; perform set_config('request.jwt.claim.sub', demo::text, true);
  select count(*) into n from public.children; assert n = 8, 'demo sees 8 children, got ' || n;
  select count(*) into n from public.marks; assert n = 4, 'demo sees 4 marks';
  select count(*) into n from public.akshara_orders; assert n = 2, 'presets visible';

  -- other teacher sees none of it, but sees presets
  perform set_config('request.jwt.claim.sub', other::text, true);
  select count(*) into n from public.children; assert n = 0, 'other sees no children';
  select count(*) into n from public.stories; assert n = 0, 'other sees no stories';
  select count(*) into n from public.profiles; assert n = 1, 'other sees only own profile';
  select count(*) into n from public.akshara_orders; assert n = 2, 'other sees presets';

  -- other cannot update or delete demo rows (silently 0 rows)
  update public.children set code_name = 'C99' where true; get diagnostics n = row_count; assert n = 0, 'cannot update others';
  delete from public.stories; get diagnostics n = row_count; assert n = 0, 'cannot delete others';

  -- other cannot insert rows claiming demo as owner
  begin
    insert into public.classes (teacher_id, name, grade) values (demo, 'evil', 1);
    assert false, 'insert as other teacher should fail';
  exception when insufficient_privilege or check_violation then null; end;

  -- other cannot attach own child to demo's class (composite FK)
  begin
    insert into public.children (teacher_id, class_id, code_name)
    values (other, '00000000-0000-4000-8000-0000000000c1', 'C50');
    assert false, 'cross-teacher class reference should fail';
  exception when foreign_key_violation then null; end;

  -- code name format enforced (own class)
  insert into public.classes (id, teacher_id, name, grade) values ('00000000-0000-4000-8000-0000000000c9', other, 'mine', 2);
  begin
    insert into public.children (teacher_id, class_id, code_name) values (other, '00000000-0000-4000-8000-0000000000c9', 'Ravi');
    assert false, 'real names must be rejected';
  exception when check_violation then null; end;

  -- presets cannot be edited by teachers
  update public.akshara_orders set name = 'hacked' where teacher_id is null; get diagnostics n = row_count; assert n = 0, 'presets read-only';

  -- profile insert blocked, audio write blocked
  begin insert into public.profiles (id) values (gen_random_uuid()); assert false; exception when insufficient_privilege then null; end;
  begin insert into public.story_audio values ('00000000-0000-4000-8000-0000000000d1', demo, 0, 'x'); assert false;
  exception when insufficient_privilege then null; end;

  -- anon sees nothing and cannot read
  reset role; set local role anon;
  begin perform 1 from public.children; assert false, 'anon must not read'; exception when insufficient_privilege then null; end;

  -- idempotent offline sync: duplicate client_id rejected, upsert path works
  reset role; set local role authenticated; perform set_config('request.jwt.claim.sub', demo::text, true);
  insert into public.marks (client_id, teacher_id, story_id, child_id, result)
  values ('11111111-1111-4111-8111-111111111111', demo, '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000101', 'right')
  on conflict (teacher_id, client_id) do nothing;
  insert into public.marks (client_id, teacher_id, story_id, child_id, result)
  values ('11111111-1111-4111-8111-111111111111', demo, '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000101', 'right')
  on conflict (teacher_id, client_id) do nothing;
  select count(*) into n from public.marks where client_id = '11111111-1111-4111-8111-111111111111'; assert n = 1, 'idempotent sync';

  -- approved story needs approved_at
  begin update public.stories set approved_at = null; assert false; exception when check_violation then null; end;

  -- deleting a group keeps children
  delete from public.reading_groups where id = '00000000-0000-4000-8000-0000000000b1';
  select count(*) into n from public.children where group_id is null; assert n = 4, 'children survive group delete';

  -- delete_my_data wipes everything of the caller only
  perform public.delete_my_data();
  select count(*) into n from public.children; assert n = 0, 'delete_my_data children';
  select count(*) into n from public.marks; assert n = 0, 'delete_my_data marks';
  perform set_config('request.jwt.claim.sub', other::text, true);
  select count(*) into n from public.classes; assert n = 1, 'other class untouched';
end $$;
select 'RLS OK' as result;
