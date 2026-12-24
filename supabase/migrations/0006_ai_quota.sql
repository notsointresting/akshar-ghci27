-- Daily limit on AI calls that spend the app's own free-tier keys. Anyone can sign up,
-- so each account is capped, and so is the whole app. Teachers cannot read or edit the counts.
create table public.ai_usage (
  teacher_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('story', 'voice')),
  used integer not null default 0 check (used >= 0),
  primary key (teacher_id, day, kind)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Counts one call for the signed-in teacher. False when a limit is reached.
-- Limits: keep in step with DAILY_LIMIT in src/lib/quota/index.ts.
create function public.take_ai_quota(kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  today date := (now() at time zone 'Asia/Kolkata')::date;
  per_teacher integer;
  whole_app integer;
  mine integer;
begin
  if who is null then return false; end if;
  case take_ai_quota.kind
    when 'story' then per_teacher := 30; whole_app := 300;
    when 'voice' then per_teacher := 100; whole_app := 600;
    else return false;
  end case;
  -- One caller at a time per kind, so parallel requests cannot slip past the totals.
  perform pg_advisory_xact_lock(hashtext('ai_usage:' || take_ai_quota.kind));
  select coalesce(sum(u.used), 0) into mine from public.ai_usage u
    where u.teacher_id = who and u.day = today and u.kind = take_ai_quota.kind;
  if mine >= per_teacher then return false; end if;
  if (select coalesce(sum(u.used), 0) from public.ai_usage u
      where u.day = today and u.kind = take_ai_quota.kind) >= whole_app then return false; end if;
  insert into public.ai_usage as u (teacher_id, day, kind, used)
  values (who, today, take_ai_quota.kind, 1)
  on conflict on constraint ai_usage_pkey do update set used = u.used + 1;
  return true;
end $$;
revoke all on function public.take_ai_quota(text) from public, anon;
grant execute on function public.take_ai_quota(text) to authenticated;
