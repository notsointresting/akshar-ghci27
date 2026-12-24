"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Minus, XCircle } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading } from "@/components/not-found-story";
import { Card } from "@/components/ui";
import { T } from "@/lib/i18n";
import type { Mark, SavedStory } from "@/lib/offline/db";
import { marksFor, setMark } from "@/lib/offline/store";
import { answerFor, answerProgress } from "@/lib/screens/group";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { result: "right", label: T.right, Icon: CheckCircle2, on: "border-mark-right bg-green-50 text-mark-right" },
  { result: "partly", label: T.partly, Icon: Minus, on: "border-mark-partly bg-amber-50 text-mark-partly" },
  { result: "notyet", label: T.notYet, Icon: XCircle, on: "border-mark-notyet bg-red-50 text-mark-notyet" },
] as const;

async function readMarks(storyId: string, codes: string[]) {
  const rows = await Promise.all(codes.map((code) => marksFor(storyId, code)));
  return rows.flat();
}

type Props = { story: Pick<SavedStory, "id" | "questions">; codes: string[] };

/** The same question controls for an individual child or a whole reading group. */
export function AnswerGrid({ story, codes }: Props) {
  const [marks, setMarks] = useState<Mark[] | null>();
  const [saving, setSaving] = useState(false);
  const group = codes.length > 1;

  useEffect(() => {
    let live = true;
    readMarks(story.id, codes).then(
      (rows) => live && setMarks(rows),
      () => live && setMarks(null),
    );
    return () => {
      live = false;
    };
  }, [story.id, codes]);

  async function mark(childCode: string, qIndex: number, result: Mark["result"]) {
    setSaving(true);
    try {
      await setMark({ storyId: story.id, childCode, qIndex, result });
      setMarks(await readMarks(story.id, codes));
    } catch {
      setMarks(null);
    } finally {
      setSaving(false);
    }
  }

  if (marks === undefined) return <Loading />;
  if (marks === null) {
    return (
      <p role="alert">
        <BiLabel label={T.marksUnavailable} />
      </p>
    );
  }

  const progress = answerProgress(marks, codes, story.questions.length);
  return <>
    {progress.total > 0 && (
      <Card className="flex flex-col gap-2" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <BiLabel label={T.questionsMarked} className="text-sm text-muted" />
          <span className="font-latin text-sm font-bold tabular-nums text-primary-dark">{progress.marked} / {progress.total}</span>
        </div>
        <div role="progressbar" aria-label={T.questionsMarked.en} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.marked} className="h-2.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${progress.marked / progress.total * 100}%` }} />
        </div>
      </Card>
    )}
    {story.questions.map((question, i) => (
    <Card key={i} className="flex flex-col gap-4 p-5">
      <h2 lang="te" className="text-xl font-semibold">
        {i + 1}. {question}
      </h2>
      <div className={cn("grid gap-3", group && "md:grid-cols-3")}>
        {codes.map((code) => {
          const current = answerFor(marks, code, i);
          return (
            <fieldset key={code} disabled={saving} className="min-w-0">
              <legend className={group ? "font-latin mb-1 font-bold text-primary-dark" : "sr-only"}>
                {code} <span className="sr-only">{question}</span>
              </legend>
              <div className={cn("grid gap-2.5", group ? "grid-cols-3" : "grid-cols-1")}>
                {OPTIONS.map(({ result, label, Icon, on }) => (
                  <button
                    key={result}
                    type="button"
                    aria-pressed={current === result}
                    onClick={() => mark(code, i, result)}
                    className={cn(
                      "flex min-h-16 items-center gap-0.5 rounded-xl transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98]",
                      group ? "flex-col justify-center" : "justify-between px-4 py-3",
                      current === result ? [on, "border-2"] : "border border-line bg-surface text-muted hover:bg-background",
                    )}
                  >
                    <span className={cn("flex items-center", group ? "flex-col gap-0.5" : "gap-3")}>
                      <Icon size={group ? 22 : 24} aria-hidden />
                      <BiLabel label={label} align={group ? "center" : "left"} className={group ? "text-sm" : "text-base"} />
                    </span>
                    {!group && current === result && <CheckCircle2 size={18} aria-label={T.selected.en} className="shrink-0" />}
                  </button>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </Card>
    ))}
  </>;
}
