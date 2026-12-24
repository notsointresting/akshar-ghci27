-- Apply the storage service's usual insert grant to the disposable table stub only.
begin;
grant insert on storage.objects to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare
  suffix text := '/tts/bulbul:v4-flash/voice/' || repeat('a', 40) || '.wav';
begin
  insert into storage.objects (bucket_id, name) values ('story-audio', auth.uid()::text || suffix);
  begin
    insert into storage.objects (bucket_id, name) values ('story-audio', '00000000-0000-4000-8000-000000000002' || suffix);
    raise exception 'cross-teacher audio upload accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('story-audio', auth.uid()::text || '/other.wav');
    raise exception 'unexpected upload path accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
