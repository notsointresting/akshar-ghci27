"use client";

import { useState } from "react";
import { BookOpen, Check, CircleAlert, ListChecks, Printer, Wand2, X } from "lucide-react";
import { Listen } from "@/components/listen";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { ShareStory } from "@/components/share-story";
import { Btn, Card, Chip, LetterTile, LinkBtn, PageHead, Screen, SectionHead } from "@/components/ui";
import { useStory } from "@/components/use-story";
import { checkWord } from "@/lib/engine";
import { T } from "@/lib/i18n";
import { approveStory } from "@/lib/offline/store";
import { getGroup, learnedKeys, wordsOf } from "@/lib/sample/data";
import { cn } from "@/lib/utils";

/** Screen C. Red words must be fixed before the teacher can approve. */
export function ReviewScreen({ id }: { id: string }) {
  const story = useStory(id, true);
  const [repaired, setRepaired] = useState(false);
  const [speaking, setSpeaking] = useState(-1);
  const [done, setDone] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  if (story === undefined) return <Loading />;
  if (story === null) return <StoryMissing />;

  const text = repaired && story.repaired ? story.repaired : story;
  const learned = learnedKeys(getGroup(story.groupId));
  const checked = text.sentences.map((s) => wordsOf(s).map((w) => checkWord(w, learned)));
  const all = checked.flat();
  const bad = all.filter((w) => !w.ok);
  const readable = bad.length === 0;
  const approved = done || story.approved;

  const share = all.length ? Math.round(((all.length - bad.length) / all.length) * 100) : 100;
  const missingParts = [...new Set(bad.flatMap((w) => w.missing))];
  const partText = (m: string) => `${m.startsWith("S:") ? "\u25CC" : ""}${m.slice(2)}${m.startsWith("H:") ? " (vattu)" : ""}`;

  return (
    <Screen className="max-w-3xl pb-52 lg:pb-32">
      <PageHead te={T.review.te} en="Story review" back="/" />

      <Card className="flex flex-col gap-3">
        <div>
          <p lang="te" className="text-2xl font-bold">
            {story.title}
          </p>
          <p className="font-latin text-sm font-medium text-muted">
            {getGroup(story.groupId).en} · {approved ? T.approved.en : "Draft"}
          </p>
        </div>
        {approved && (
          <Listen id={id} sentences={text.sentences} onSentence={setSpeaking} onStop={() => setSpeaking(-1)} />
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <div role="status" className="flex flex-col gap-3">
          <span className="font-latin text-sm font-semibold text-muted">Story word check</span>
          <div className="flex items-center justify-between gap-2 font-latin">
            <span className={cn("text-2xl font-bold sm:text-3xl", readable ? "text-mark-right" : "text-foreground")}>
              {readable ? <Check size={18} aria-hidden className="mr-1 inline" /> : null}
              {share}% readable
            </span>
            <span className="text-right text-xs text-muted">
              {all.length - bad.length} of {all.length} words · {getGroup(story.groupId).en}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-chip" aria-hidden>
            <div className={cn("h-full rounded-full", readable ? "bg-mark-right" : "bg-primary")} style={{ width: `${share}%` }} />
          </div>
        </div>
        {missingParts.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-line/60 pt-3">
            <span className="font-latin text-sm font-medium text-muted">Letters not learned yet</span>
            <div className="flex flex-wrap gap-2">
              {missingParts.map((m) => (
                <LetterTile key={m} className="h-10 w-auto min-w-12 border-line/60 bg-warm px-3 text-warm-ink">
                  {partText(m)}
                </LetterTile>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-latin text-sm font-semibold">Story text</span>
          <Chip>{text.sentences.length} sentences</Chip>
        </div>
        {checked.map((ws, i) => (
          <div key={i} className={cn("flex flex-col gap-2", i > 0 && "border-t border-line/60 pt-3")}>
            <p lang="te" aria-current={speaking === i} className="rounded-lg bg-read-page px-3 py-2 text-2xl font-semibold leading-[2] aria-current:bg-sentence-tint">
              {ws.map((w, j) => (
                <span
                  key={j}
                  className={cn(
                    "mr-2 inline-block rounded-lg px-1",
                    !w.ok && "text-mark-notyet underline decoration-mark-notyet decoration-wavy decoration-2 underline-offset-4",
                  )}
                >
                  {!w.ok && <X size={14} className="mr-0.5 inline" aria-label="not readable" />}
                  {w.word}
                </span>
              ))}
            </p>
            {ws.filter((w) => !w.ok).map((w, j) => (
              <span key={j} className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1 text-sm text-mark-notyet">
                <CircleAlert size={16} aria-hidden />
                <span lang="te" className="font-semibold">&ldquo;{w.word}&rdquo;</span>
                <span className="font-latin">needs {w.missing.map(partText).join(", ")}</span>
              </span>
            ))}
          </div>
        ))}
      </Card>

      {!approved && (
        <Card className="flex flex-col gap-2">
          <SectionHead te={T.questions.te} en={T.questions.en} />
          <ol className="list-decimal space-y-2 pl-6 text-xl" lang="te">
            {text.questions.map((q, i) => <li key={i}>{q}</li>)}
          </ol>
        </Card>
      )}
      {saveFailed && <p role="alert"><BiLabel label={T.saveError} /></p>}

      {!approved && (
        <div className="fixed inset-x-0 bottom-[84px] z-20 border-t border-line bg-surface px-4 py-3 lg:bottom-0 lg:left-60">
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            <div className="flex gap-3">
              {!readable && story.repaired && (
                <Btn className="flex-1" onClick={() => setRepaired(true)}>
                  <Wand2 size={20} aria-hidden />
                  <BiLabel label={T.fix} />
                </Btn>
              )}
              <Btn
                className={cn(readable && "flex-1")}
                variant={readable ? "primary" : "secondary"}
                disabled={!readable}
                onClick={async () => {
                  setSaveFailed(false);
                  try {
                    await approveStory({ ...story, ...text });
                    setDone(true);
                  } catch {
                    setSaveFailed(true);
                  }
                }}
              >
                <Check size={20} aria-hidden />
                <BiLabel label={T.approve} />
              </Btn>
            </div>
            <p className="text-center font-latin text-xs text-muted">A teacher approves every story before a child sees it.</p>
          </div>
        </div>
      )}

      {approved && (
        <Card className="flex flex-col gap-3 border-mark-right">
          <p role="status" className="flex items-center gap-2 font-bold text-mark-right">
            <Check aria-hidden /> <BiLabel label={T.approved} />
          </p>
          <div className="grid grid-cols-3 gap-2">
            <LinkBtn href={`/read/${story.id}`} variant="secondary" className="flex-col px-1">
              <BookOpen size={20} aria-hidden />
              <BiLabel label={T.read} align="center" className="text-base" />
            </LinkBtn>
            <LinkBtn href={`/questions/${story.id}`} variant="secondary" className="flex-col px-1">
              <ListChecks size={20} aria-hidden />
              <BiLabel label={T.questions} align="center" className="text-base" />
            </LinkBtn>
            <LinkBtn href={`/print/${story.id}`} variant="secondary" className="flex-col px-1">
              <Printer size={20} aria-hidden />
              <BiLabel label={T.print} align="center" className="text-base" />
            </LinkBtn>
          </div>
          <ShareStory id={story.id} />
        </Card>
      )}
    </Screen>
  );
}
