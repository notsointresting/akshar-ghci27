-- Keep the private bucket and teacher read/delete rules from 0003. Allow only
-- new sentence cache objects under the signed-in teacher's own prefix.
create policy sentence_audio_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'story-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]+/tts/[a-zA-Z0-9._:-]+/[a-zA-Z0-9_-]+/[0-9a-f]{40}[.]wav$'
  );
