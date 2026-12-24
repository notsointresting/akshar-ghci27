#!/usr/bin/env bash
# Runs migrations + seed + RLS tests against a throwaway local Postgres (no Supabase needed).
# Usage: supabase/tests/run.sh   (needs postgres binaries; set PGBIN if not on PATH)
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN=${PGBIN:-$(dirname "$(command -v initdb || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}
DIR=$(mktemp -d); PORT=${PGPORT:-54399}
trap '"$PGBIN/pg_ctl" -D "$DIR/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
"$PGBIN/initdb" -D "$DIR/data" -U postgres --auth=trust >/dev/null
"$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR" -w start >/dev/null
P="psql -h $DIR -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c 'create database t' -d postgres
P="$P -d t"
$P -f tests/00_stubs.sql
for f in migrations/*.sql; do $P -f "$f"; done
$P -f seed.sql
$P -f tests/classroom_sync.sql
$P -f tests/sentence_audio.sql
$P -f tests/ai_quota.sql
$P -f tests/rls_test.sql
