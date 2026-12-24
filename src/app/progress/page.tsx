"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Minus, PencilLine, X } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Card, Chip, LinkBtn, PageHead, Screen, SectionHead } from "@/components/ui";
import { T } from "@/lib/i18n";
import { lastReads, latestProfiles, listApproved, marksFor } from "@/lib/offline/store";
import { CHILDREN, GROUPS, SAMPLE_STORIES } from "@/lib/sample/data";
import { groupProgress, storyTitles, withLastReads, type MarkCounts } from "@/lib/screens/progress";
import { partLabel, type ReadingProfile } from "@/lib/screens/assessment";
import { cn } from "@/lib/utils";

const RESULTS = [
  { result: "right", label: T.right, Icon: Check, color: "text-mark-right" },
  { result: "partly", label: T.partly, Icon: Minus, color: "text-mark-partly" },
  { result: "notyet", label: T.notYet, Icon: X, color: "text-mark-notyet" },
] as const;

function Results({ counts, placeholder }: { counts: MarkCounts; placeholder?: string }) {
  return (
    <span className="grid grid-cols-3 gap-1">
      {RESULTS.map(({ result, label, Icon, color }) => (
        <span key={result} className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-2">
          <span className={`font-latin flex items-center gap-1 text-lg font-bold ${color}`}>
            <Icon size={18} aria-hidden />
            {placeholder ?? counts[result]}
          </span>
          <BiLabel label={label} align="center" className="text-sm" />
        </span>
      ))}
    </span>
  );
}

async function loadProgress() {
  const [approved, reads, profiles] = await Promise.all([listApproved(), lastReads(), latestProfiles()]);
  const titles = storyTitles(SAMPLE_STORIES, approved);
  const marks = await Promise.all(
    CHILDREN.flatMap(({ code }) => Array.from(titles.keys(), (id) => marksFor(id, code))),
  );
  return { groups: groupProgress(GROUPS, withLastReads(CHILDREN, reads), titles, marks.flat()), practice: practiceCounts(profiles), ready: practiceReady(profiles) };
}

/** Children whose latest check left letters to practise. Profiles arrive newest first. */
function practiceReady(profiles: ReadingProfile[]) {
  return CHILDREN.map((c) => c.code).filter((code) => profiles.find((p) => p.childCode === code)?.practiceParts.length);
}

/** Latest check per child, then how many children need each letter. */
function practiceCounts(profiles: ReadingProfile[]) {
  const latest = new Map<string, ReadingProfile>();
  for (const p of profiles) if (!latest.has(p.childCode)) latest.set(p.childCode, p);
  const counts = new Map<string, number>();
  for (const p of latest.values()) for (const part of p.practiceParts) counts.set(part, (counts.get(part) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const roster = { groups: groupProgress(GROUPS, CHILDREN, storyTitles(SAMPLE_STORIES, []), []), practice: [] as [string, number][], ready: [] as string[] };

export default function Progress() {
  const [progress, setProgress] = useState<typeof roster | null>();
  const [filter, setFilter] = useState<string>("all");
  const placeholder = progress === undefined ? "…" : progress === null ? "—" : undefined;

  useEffect(() => {
    let live = true;
    loadProgress().then(
      (data) => live && setProgress(data),
      () => live && setProgress(null),
    );
    return () => {
      live = false;
    };
  }, []);

  const groups = (progress ?? roster).groups.filter(({ group }) => filter === "all" || group.id === filter);
  const kids = groups.flatMap((g) => g.children);
  const total = kids.reduce(
    (t, c) => ({ right: t.right + c.counts.right, partly: t.partly + c.counts.partly, notyet: t.notyet + c.counts.notyet }),
    { right: 0, partly: 0, notyet: 0 },
  );
  const marked = total.right + total.partly + total.notyet;
  const practice = (progress ?? roster).practice;
  const tabs = [{ id: "all", label: `All (${CHILDREN.length})` }, ...GROUPS.map((g) => ({ id: g.id, label: g.en }))];

  return (
    <Screen>
      <PageHead te={T.progress.te} en="Student progress" />

      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}
            className={cn("font-latin min-h-12 rounded-xl border px-3 text-sm font-semibold transition-colors",
              filter === t.id ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted")}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Stat value={kids.length} label={T.children} />
        <Stat value={placeholder ?? kids.filter((c) => c.lastRead).length} label={T.lastRead} />
        <Stat value={placeholder ?? kids.reduce((n, c) => n + c.stories.length, 0)} label={T.storiesMarked} />
      </div>

      <Card className="flex flex-col gap-3">
        <SectionHead te={T.questions.te} en={`${placeholder ?? marked} answers marked`} />
        <AnswerBar counts={total} />
        <Results counts={total} placeholder={placeholder} />
      </Card>

      {progress === null && (
        <p role="alert">
          <BiLabel label={T.marksUnavailable} />
        </p>
      )}

      <SectionHead te={T.children.te} en={`Class roster · ${kids.length} shown`} />
      <ul className="grid gap-3 lg:grid-cols-2">
        {groups.flatMap(({ group, children }) =>
          children.map(({ code, stories, counts, lastRead }) => (
            <li key={code}>
              <Card className="p-0">
                <details className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none flex-col gap-3 p-4">
                    <span className="flex items-center gap-3">
                      <Chip className="text-base">{code}</Chip>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span lang="te" className="truncate font-semibold">{lastRead ?? "—"}</span>
                        <span className="font-latin text-xs text-muted">{group.en} · {lastRead ? T.lastRead.en : "Not read yet"}</span>
                      </span>
                      <ChevronDown className="shrink-0 text-primary group-open:rotate-180" aria-hidden />
                    </span>
                    <AnswerBar counts={counts} />
                  <Results counts={counts} placeholder={placeholder} />
                  </summary>
                  <div className="mx-4 mb-4 divide-y divide-line rounded-xl bg-background px-3">
                    {progress === undefined && <p role="status">…</p>}
                    {progress !== undefined && stories.length === 0 && (
                      <BiLabel label={progress ? T.noMarks : T.marksUnavailable} className="py-3 text-muted" />
                    )}
                    {progress?.ready.includes(code) && (
                      <div className="py-3">
                        <LinkBtn href={`/practice/${code}`} className="w-full"><BiLabel label={T.practiseNow} /></LinkBtn>
                      </div>
                    )}
                    {stories.map((story) => (
                      <div key={story.id} className="flex flex-col gap-2 py-3">
                        <p lang="te" className="font-bold">{story.title}</p>
                        <Results counts={story.counts} />
                      </div>
                    ))}
                  </div>
                </details>
              </Card>
            </li>
          )),
        )}
      </ul>

      <Card className="flex flex-col gap-3">
        <SectionHead te={T.practiceLetters.te} en={`${T.practiceLetters.en} · whole class`} />
        {practice.length ? (
          <div className="flex flex-wrap gap-2">
            {practice.map(([part, n]) => (
              <span key={part} className="flex flex-col items-center rounded-lg border border-line/60 bg-warm px-3 py-1.5 text-warm-ink">
                <span lang="te" className="text-2xl font-semibold">{partLabel(part)}</span>
                <span className="font-latin text-xs">{n}/{CHILDREN.length}</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="font-latin text-sm text-muted">No reading checks saved yet.</p>
        )}
        <LinkBtn href="/make" className="w-full">
          <PencilLine size={20} aria-hidden />
          <BiLabel label={T.make} />
        </LinkBtn>
      </Card>
    </Screen>
  );
}

function Stat({ value, label }: { value: number | string; label: { te: string; en: string } }) {
  return (
    <Card className="flex min-w-0 flex-col items-start gap-2 bg-accent-wash p-3 sm:p-4">
      <span className="font-latin text-2xl font-bold text-primary-dark sm:text-3xl">{value}</span>
      <BiLabel label={label} className="text-xs text-muted" />
    </Card>
  );
}

function AnswerBar({ counts }: { counts: MarkCounts }) {
  const total = counts.right + counts.partly + counts.notyet;
  return (
    <div aria-hidden className="flex h-3 w-full overflow-hidden rounded-full bg-chip">
      {total > 0 && <>
        <div className="bg-mark-right" style={{ width: `${counts.right / total * 100}%` }} />
        <div className="bg-mark-partly" style={{ width: `${counts.partly / total * 100}%` }} />
        <div className="bg-mark-notyet" style={{ width: `${counts.notyet / total * 100}%` }} />
      </>}
    </div>
  );
}
