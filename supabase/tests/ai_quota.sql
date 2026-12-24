-- A teacher is capped per day, cannot touch the counts, and does not use up another's share.
begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000a001'), ('00000000-0000-4000-8000-00000000a002');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a001', true);
do $$
begin
  for i in 1..30 loop
    if not public.take_ai_quota('story') then raise exception 'refused inside the limit'; end if;
  end loop;
  if public.take_ai_quota('story') then raise exception 'allowed over the limit'; end if;
  if public.take_ai_quota('other') then raise exception 'unknown kind allowed'; end if;
  if not public.take_ai_quota('voice') then raise exception 'voice shares the story count'; end if;
  begin
    delete from public.ai_usage;
    raise exception 'teacher could reset the count';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a002', true);
  if not public.take_ai_quota('story') then raise exception 'second teacher blocked'; end if;
end $$;
rollback;
