-- Demo data for local dev and the hackathon demo. Runs on `supabase db reset` (never on production).
-- Code names only. The demo teacher signs in with demo@akshar.test / demo-password-local
-- on a LOCAL stack only. For the hosted project, create the teacher via Auth and reuse the rest.

-- Built-in order presets. Placeholders: the real step lists are generated from
-- data/akshara-order/*.json by the engine workstream (replace `steps` when those land).
insert into public.akshara_orders (id, teacher_id, slug, name, steps) values
  ('00000000-0000-4000-8000-0000000000a1', null, 'ap-textbook', 'AP textbook order',
   '[{"step":1,"label":"Vowels","parts":["V:అ","V:ఆ","V:ఇ","V:ఈ"]},{"step":2,"label":"First consonants","parts":["C:క","C:ర","C:మ","C:త"]}]'),
  ('00000000-0000-4000-8000-0000000000a2', null, 'research-order', 'Research order',
   '[{"step":1,"label":"High-frequency letters","parts":["V:అ","C:క","C:ర","C:మ"]},{"step":2,"label":"Add vowel signs","parts":["M:ా","M:ి"]}]')
on conflict do nothing;

-- Demo teacher (local auth stack). The sign-up trigger creates the profile row.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'demo@akshar.test', crypt('demo-password-local', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"Demo teacher"}', now(), now())
on conflict (id) do nothing;

update public.profiles set school_label = 'Demo school' where id = '00000000-0000-4000-8000-000000000001';

insert into public.classes (id, teacher_id, name, grade) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'Class 1 demo', 1)
on conflict do nothing;

insert into public.reading_groups (id, teacher_id, class_id, name, order_id, order_step, learned_parts) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000c1',
   'Group A', '00000000-0000-4000-8000-0000000000a1', 2, array['V:అ','V:ఆ','V:ఇ','V:ఈ','C:క','C:ర','C:మ','C:త']),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000c1',
   'Group B', '00000000-0000-4000-8000-0000000000a1', 1, array['V:అ','V:ఆ','V:ఇ','V:ఈ'])
on conflict do nothing;

insert into public.children (id, teacher_id, class_id, group_id, code_name)
select ('00000000-0000-4000-8000-0000000001' || lpad(n::text, 2, '0'))::uuid,
       '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000c1',
       case when n <= 4 then '00000000-0000-4000-8000-0000000000b1'::uuid else '00000000-0000-4000-8000-0000000000b2'::uuid end,
       'C' || lpad(n::text, 2, '0')
from generate_series(1, 8) n
on conflict do nothing;

insert into public.stories (id, teacher_id, group_id, title, theme, sentences, questions, status, approved_at, measures, provider) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000b1',
   'DEMO: placeholder story', 'family',
   array['(demo sentence 1 - replace with a reviewed Telugu story)', '(demo sentence 2)'],
   array['(demo question 1)', '(demo question 2)', '(demo question 3)'],
   'approved', now(), '{"readable":1.0,"aksharasPerSentence":4,"complexShare":0,"heartWordShare":0}', 'seed')
on conflict do nothing;

insert into public.marks (client_id, teacher_id, story_id, child_id, result)
select gen_random_uuid(), '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000d1',
       ('00000000-0000-4000-8000-0000000001' || lpad(n::text, 2, '0'))::uuid,
       (array['right','partly','notyet','right'])[1 + (n % 4)]::public.mark_result
from generate_series(1, 4) n
on conflict do nothing;
