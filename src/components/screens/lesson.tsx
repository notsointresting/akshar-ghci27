"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Check, Pencil } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { Btn, Card, PageHead, Screen } from "@/components/ui";
import { useLesson } from "@/components/use-lesson";
import { T } from "@/lib/i18n";
import { saveLesson } from "@/lib/offline/store";
import { draftLines, LESSON_GROUPS, lineProblem, withLine, type Lesson, type LessonGroup, type LessonLines } from "@/lib/screens/lesson";
import { cn } from "@/lib/utils";

const TINT: Record<LessonGroup["id"], string> = {
  yellow: "border-amber-300 bg-amber-50",
  blue: "border-sky-300 bg-sky-50",
  green: "border-emerald-300 bg-emerald-50",
};

export function LessonScreen({ id }: { id: string }) {
  const loaded = useLesson(id);
  if (loaded === undefined) return <Loading />;
  if (!loaded) return <StoryMissing />;
  return <Editor key={id} lesson={loaded.lesson} start={loaded.approved ?? draftLines(loaded.lesson)} />;
}

function Editor({ lesson, start }: { lesson: Lesson; start: LessonLines }) {
  const router = useRouter();
  const [lines, setLines] = useState(start);
  const [failed, setFailed] = useState(false);

  async function approve() {
    try {
      await saveLesson(lesson.id, lines);
      router.push(`/board/${lesson.id}`);
    } catch {
      setFailed(true);
    }
  }

  return (
    <Screen className="max-w-3xl">
      <PageHead te={lesson.title} en={lesson.book} back="/lesson" />
      <p className="rounded-xl border border-mark-partly bg-warm p-3"><BiLabel label={lesson.checked ? T.lessonChecked : T.lessonDraft} /></p>
      <ol className="flex flex-col gap-4">
        {lesson.parts.map((part, p) => (
          <li key={p}>
            <Card className="flex flex-col gap-3">
              <h2 className="font-latin text-sm font-semibold text-primary-dark"><span lang="te" className="font-sans">{T.part.te}</span> {p + 1}</h2>
              <p className="text-sm leading-relaxed text-muted">{part.what}</p>
              {LESSON_GROUPS.map((group, g) => (
                <Line key={group.id} group={group} part={p} line={lines[p][g]} choices={part.lines[g]}
                  onChange={(line) => setLines((all) => withLine(all, p, g, line))} />
              ))}
            </Card>
          </li>
        ))}
      </ol>
      {failed && <p role="alert" className="text-mark-notyet"><BiLabel label={T.saveError} /></p>}
      <Btn className="min-h-14" onClick={approve}><Check size={22} aria-hidden /><BiLabel label={T.approveLesson} align="center" /></Btn>
      <p lang="en" className="font-latin text-xs text-muted">
        Lines written by {lesson.models.join(" and ")}. The lesson text stays in the printed book; the summaries here are our own.
      </p>
    </Screen>
  );
}

function Line({ group, part, line, choices, onChange }: {
  group: LessonGroup; part: number; line: string; choices: string[]; onChange: (line: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState("");
  const field = useId();
  const problem = own.trim() ? lineProblem(own, group) : null;

  function use(next: string) {
    onChange(next.trim().normalize("NFC"));
    setOwn("");
    setOpen(false);
  }

  return (
    <div className={cn("rounded-xl border p-3", TINT[group.id])}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted"><span lang="te" className="font-bold">{group.te}</span> <span lang="en" className="font-latin">· {group.en}, first {group.known} letter lessons</span></p>
          {line ? <p lang="te" className="wrap-anywhere text-2xl font-bold leading-relaxed">{line}</p> : <BiLabel label={T.noLine} className="py-1 text-muted" />}
        </div>
        <Btn variant="secondary" className="shrink-0 px-3" aria-expanded={open} aria-label={`${T.change.en}: ${group.en}, part ${part + 1}`} onClick={() => setOpen(!open)}>
          <Pencil size={18} aria-hidden /><BiLabel label={T.change} className="hidden sm:flex" />
        </Btn>
      </div>
      {open && (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          {choices.map((c) => (
            <button key={c} type="button" aria-pressed={c === line} onClick={() => use(c)} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-left hover:bg-background">
              <span lang="te" className="text-xl font-semibold">{c}</span>
              {c === line && <Check size={20} aria-hidden className="shrink-0 text-primary" />}
            </button>
          ))}
          <label htmlFor={field} className="mt-1"><BiLabel label={T.ownLine} /></label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id={field} lang="te" value={own} maxLength={80} autoComplete="off" onChange={(e) => setOwn(e.target.value)}
              aria-invalid={!!problem} aria-describedby={`${field}-note`} className="min-h-12 w-full min-w-0 rounded-xl border border-line bg-surface px-4 text-xl" />
            <Btn disabled={!own.trim() || !!problem} onClick={() => use(own)} className="shrink-0"><BiLabel label={T.useLine} align="center" /></Btn>
          </div>
          <div id={`${field}-note`} role="status" className="text-mark-notyet">
            {problem?.reason === "long" && <BiLabel label={T.lineLong} />}
            {problem?.reason === "letters" && (
              <span className="flex flex-wrap items-center gap-2"><BiLabel label={T.notLearned} /><span lang="te" className="text-2xl font-bold">{problem.letters.join("  ")}</span></span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
