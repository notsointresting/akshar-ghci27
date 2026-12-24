-- Offline ids (including sample story slugs) are local to one teacher.
-- Existing rows have no client reference and are unaffected by these constraints.
alter table public.classes
  add column client_ref text,
  add unique (teacher_id, client_ref);

alter table public.reading_groups
  add column client_ref text,
  add unique (teacher_id, class_id, client_ref);

alter table public.stories
  add column client_ref text,
  add unique (teacher_id, client_ref);

-- Older marks have no known question. Keep them unassigned, never guess question 0.
alter table public.marks
  add column question_index smallint check (question_index between 0 and 4),
  add unique (teacher_id, story_id, child_id, question_index);

-- These four tables retain the teacher-only RLS policies from 0002.
