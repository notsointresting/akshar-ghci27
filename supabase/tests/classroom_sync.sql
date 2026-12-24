-- Run against the disposable test database after seed.sql, before rls_test.sql.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

do $$
declare
  owner_id uuid := auth.uid();
  story uuid := '00000000-0000-4000-8000-0000000000d1';
  child uuid := '00000000-0000-4000-8000-000000000101';
begin
  insert into public.marks (teacher_id, story_id, child_id, question_index, result, client_id)
  select owner_id, story, child, i, 'right', gen_random_uuid() from generate_series(0,2) as i;
  insert into public.marks (teacher_id, story_id, child_id, question_index, result, client_id)
  values (owner_id, story, child, 1, 'partly', gen_random_uuid())
  on conflict (teacher_id, story_id, child_id, question_index)
  do update set result = excluded.result;
  assert (select count(*) = 3 from public.marks where child_id = child and question_index is not null);
  assert (select result = 'partly' from public.marks where child_id = child and question_index = 1);
  begin
    insert into public.marks (teacher_id, story_id, child_id, question_index, result, client_id)
    values (owner_id, story, child, -1, 'right', gen_random_uuid());
    raise exception 'negative question index accepted';
  exception when check_violation then null;
  end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
  assert not exists (select 1 from public.marks where story_id = story);
end $$;
rollback;
