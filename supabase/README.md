# Supabase setup

The database for the hosted app (Supabase, Mumbai).

| File | What it does |
| --- | --- |
| `migrations/0001_init.sql` | Tables: profiles, akshara_orders, classes, reading_groups, children, stories, story_audio, marks. |
| `migrations/0002_rls.sql` | Row-level security on every table. A teacher sees only their own rows. |
| `migrations/0003_auth_storage_functions.sql` | Profile on sign-up, private `story-audio` bucket and its policies, `delete_my_data()`. |
| `migrations/0004_classroom_sync.sql` | Classroom data sync. |
| `migrations/0005_sentence_audio.sql` | Saved audio for each sentence. |
| `migrations/0006_ai_quota.sql` | Daily AI limits. |
| `seed.sql` | Demo teacher, class, two groups, 8 children (C01 to C08), one placeholder story, marks. Local only. |
| `config.toml` | Local stack settings for `supabase start`. |
| `tests/run.sh` | Spins up a throwaway Postgres, runs migrations + seed + RLS tests. No Supabase needed. |

## How the data is shaped

- Every row carries `teacher_id`. Child, group, story and mark rows use composite foreign keys `(x_id, teacher_id)`, so a row can never point at another teacher's class, group or story, even by mistake.
- Children are `C01`, `C02` ... only. A check constraint rejects anything else, so a real name cannot be stored.
- Built-in akshara orders are `akshara_orders` rows with `teacher_id` null. Everyone signed in can read them; nobody but the service role can change them. The seed holds two placeholders; load the real steps from `data/akshara-order/` when the engine workstream lands them.
- `marks.client_id` is made on the device (Dexie). Sync with `upsert(..., { onConflict: "teacher_id,client_id", ignoreDuplicates: true })` and a retry can never double-count.
- Audio files live in the private bucket `story-audio` at `{teacher_id}/{story_id}/{n}.mp3`. Only the server (service role) uploads. Teachers can read and delete their own folder.
- `rpc("delete_my_data")` is the one-tap delete. Afterwards the server should remove the `{teacher_id}/` folder from Storage (`supabaseAdmin().storage.from("story-audio").remove([...])`), because SQL cannot delete bucket files.

## Test the rules locally (no account needed)

```bash
supabase/tests/run.sh          # needs Postgres 15+ binaries; PGBIN=/usr/lib/postgresql/16/bin if not on PATH
```

It prints `RLS OK` or fails on the first broken rule. CI runs it on every push.

## Apply to a real project

1. Create the project at supabase.com, region **South Asia (Mumbai) ap-south-1**. Save the database password in a password manager, not in Git.
2. Link and push the migrations:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push            # applies migrations/ only, never seed.sql
   ```
3. Presets: run the `akshara_orders` insert from `seed.sql` (the two rows with `teacher_id` null) in the SQL editor. Do not run the demo teacher part on production.
4. Auth, Dashboard > Authentication:
   - Providers: Email on. "Confirm email" can stay on; the login screen uses the 6-digit code.
   - URL configuration: Site URL = the Vercel URL; add `<vercel-url>/auth/callback` and `http://localhost:3000/auth/callback` as redirect URLs.
   - Email template "Magic Link": include `{{ .Token }}` so the code appears in the email.
   - The built-in email sender is rate limited (a few per hour). Fine for the demo; add free SMTP (for example Resend free tier) before any real pilot.
5. Copy `Project URL`, `anon` key and `service_role` key into `.env.local` and Vercel.
6. Regenerate types: `npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts`.
7. Run Dashboard > Advisors (security) and fix anything it flags.
8. Free projects pause after a week idle.

## Demo login (local stack only)

`demo@akshar.test` / `demo-password-local`, created by `seed.sql`. For the hosted demo, sign in once by email code, then change `teacher_id` of the seed rows to that user (or sign in as demo after creating that user in Auth).
