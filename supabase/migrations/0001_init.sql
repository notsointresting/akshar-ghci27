-- Akshar core tables. Region: Mumbai (ap-south-1).
-- Privacy rules baked in: children are code names only (C01, C02). No real names, no photos,
-- no voice. Every row belongs to one teacher (teacher_id = auth.uid()); RLS in 0002.

create extension if not exists pgcrypto;

create type public.mark_result as enum ('right', 'partly', 'notyet');
create type public.story_status as enum ('draft', 'approved');

-- Keep updated_at honest.
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- One row per teacher, created automatically on sign-up (see 0003).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  school_label text not null default '' check (char_length(school_label) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Akshara teaching orders. teacher_id null = built-in preset (AP textbook, research order),
-- readable by everyone, writable only by the service role. Teachers may keep their own copies.
create table public.akshara_orders (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.profiles (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  name text not null check (char_length(name) between 1 and 80),
  -- Ordered steps, e.g. [{"step":1,"label":"Vowels","parts":["V:అ","V:ఆ"]}]
  steps jsonb not null check (jsonb_typeof(steps) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index akshara_orders_preset_slug on public.akshara_orders (slug) where teacher_id is null;
create unique index akshara_orders_teacher_slug on public.akshara_orders (teacher_id, slug) where teacher_id is not null;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  grade smallint not null check (grade between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, teacher_id)  -- target for composite foreign keys below
);
create index classes_teacher on public.classes (teacher_id);

-- A reading group: children who share the same learned akshara parts.
create table public.reading_groups (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  class_id uuid not null,
  name text not null check (char_length(name) between 1 and 60),
  order_id uuid references public.akshara_orders (id) on delete set null,
  order_step integer not null default 0 check (order_step >= 0),
  -- Parts the group has learned, e.g. {"V:అ","C:క"}. Sent to the model as plain letters.
  learned_parts text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (class_id, teacher_id) references public.classes (id, teacher_id) on delete cascade,
  unique (id, teacher_id)
);
create index reading_groups_class on public.reading_groups (class_id);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  class_id uuid not null,
  group_id uuid,
  -- Code name only. Never a real name.
  code_name text not null check (code_name ~ '^C[0-9]{2,3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (class_id, teacher_id) references public.classes (id, teacher_id) on delete cascade,
  foreign key (group_id, teacher_id) references public.reading_groups (id, teacher_id) on delete set null (group_id),
  unique (class_id, code_name),
  unique (id, teacher_id)
);
create index children_class on public.children (class_id);
create index children_group on public.children (group_id);

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  theme text not null default '',
  sentences text[] not null check (cardinality(sentences) between 1 and 20),
  questions text[] not null default '{}' check (cardinality(questions) <= 5),
  status public.story_status not null default 'draft',
  -- Engine measures: {"readable":1.0,"aksharasPerSentence":6.2,"complexShare":0.1,"heartWordShare":0.08}
  measures jsonb not null default '{}',
  provider text not null default '',
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (group_id, teacher_id) references public.reading_groups (id, teacher_id) on delete set null (group_id),
  unique (id, teacher_id),
  check ((status = 'approved') = (approved_at is not null))
);
create index stories_teacher on public.stories (teacher_id, created_at desc);
create index stories_group on public.stories (group_id);

-- Per-sentence audio (Sarvam Bulbul), file lives in Storage bucket story-audio.
create table public.story_audio (
  story_id uuid not null,
  teacher_id uuid not null,
  sentence_index integer not null check (sentence_index >= 0),
  storage_path text not null,
  created_at timestamptz not null default now(),
  primary key (story_id, sentence_index),
  foreign key (story_id, teacher_id) references public.stories (id, teacher_id) on delete cascade
);

-- Adult-tap marks: Right / Partly / Not yet. client_id makes offline sync idempotent
-- (Dexie generates it, upsert on conflict does nothing twice).
create table public.marks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  teacher_id uuid not null,
  story_id uuid not null,
  child_id uuid not null,
  result public.mark_result not null,
  marked_at timestamptz not null default now(),
  foreign key (story_id, teacher_id) references public.stories (id, teacher_id) on delete cascade,
  foreign key (child_id, teacher_id) references public.children (id, teacher_id) on delete cascade,
  unique (teacher_id, client_id)
);
create index marks_child on public.marks (child_id, marked_at desc);
create index marks_story on public.marks (story_id);

-- updated_at triggers
create trigger t_upd before update on public.profiles for each row execute function public.set_updated_at();
create trigger t_upd before update on public.akshara_orders for each row execute function public.set_updated_at();
create trigger t_upd before update on public.classes for each row execute function public.set_updated_at();
create trigger t_upd before update on public.reading_groups for each row execute function public.set_updated_at();
create trigger t_upd before update on public.children for each row execute function public.set_updated_at();
create trigger t_upd before update on public.stories for each row execute function public.set_updated_at();
