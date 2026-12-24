-- Sign-up trigger, audio bucket, one-tap delete.

-- Create a profile row for every new teacher.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Private bucket for sentence audio. Path: {teacher_id}/{story_id}/{sentence_index}.mp3
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-audio', 'story-audio', false, 2097152, array['audio/mpeg','audio/wav','audio/ogg'])
on conflict (id) do nothing;

-- Teachers may read and delete only files under their own id folder. Uploads are server-side.
create policy story_audio_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'story-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy story_audio_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'story-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- One-tap delete: wipes the caller's classes, children, stories, marks and audio rows.
-- Profile stays so the teacher can keep using the app. (Audio files: the server removes
-- the {teacher_id}/ folder in Storage after calling this, see README.)
create function public.delete_my_data() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.stories where teacher_id = (select auth.uid());
  delete from public.classes where teacher_id = (select auth.uid());
  delete from public.akshara_orders where teacher_id = (select auth.uid());
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
