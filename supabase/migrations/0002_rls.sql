-- Row-level security on every table. A teacher sees and changes only their own rows.
-- The service role (server only) bypasses RLS; anon gets nothing.

alter table public.profiles enable row level security;
alter table public.akshara_orders enable row level security;
alter table public.classes enable row level security;
alter table public.reading_groups enable row level security;
alter table public.children enable row level security;
alter table public.stories enable row level security;
alter table public.story_audio enable row level security;
alter table public.marks enable row level security;

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- profiles: own row. Insert happens via trigger (0003), so no insert policy.
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete on public.profiles for delete to authenticated using (id = (select auth.uid()));
revoke insert on public.profiles from authenticated;

-- akshara_orders: everyone signed in reads presets; teachers manage only their own copies.
create policy orders_select on public.akshara_orders for select to authenticated
  using (teacher_id is null or teacher_id = (select auth.uid()));
create policy orders_insert on public.akshara_orders for insert to authenticated
  with check (teacher_id = (select auth.uid()));
create policy orders_update on public.akshara_orders for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy orders_delete on public.akshara_orders for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- Same four policies for each teacher-owned table.
do $$
declare t text;
begin
  foreach t in array array['classes','reading_groups','children','stories','marks'] loop
    execute format('create policy %I on public.%I for select to authenticated using (teacher_id = (select auth.uid()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (teacher_id = (select auth.uid()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (teacher_id = (select auth.uid()))', t || '_delete', t);
  end loop;
end $$;

-- story_audio: teachers read and delete their own; only the server (service role) writes audio.
create policy story_audio_select on public.story_audio for select to authenticated using (teacher_id = (select auth.uid()));
create policy story_audio_delete on public.story_audio for delete to authenticated using (teacher_id = (select auth.uid()));
revoke insert, update on public.story_audio from authenticated;
