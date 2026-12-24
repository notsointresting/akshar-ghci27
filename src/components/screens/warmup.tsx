"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Layers } from "lucide-react";
import { ReadLink } from "@/components/read-link";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { Art, ART, Btn, Card, LinkBtn, PageHead, Screen } from "@/components/ui";
import { WordBreakdown } from "@/components/word-breakdown";
import { useStory } from "@/components/use-story";
import { T } from "@/lib/i18n";
import { warmupWords, warmupProgress } from "@/lib/screens/warmup";
import { cn } from "@/lib/utils";

export function WarmupScreen({ id }: { id: string }) {
  const story = useStory(id);
  if (story === undefined) return <Loading />;
  if (story === null) return <StoryMissing />;
  return <Practice key={id} id={id} story={story} />;
}

function Practice({ id, story }: { id: string; story: NonNullable<ReturnType<typeof useStory>> }) {
  const words = warmupWords(story.sentences);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [viewed, setViewed] = useState<string[]>([]);
  const word = words[index];
  const progress = warmupProgress(words, viewed);

  function select(next: number) {
    if (next < 0 || next >= words.length) return;
    setIndex(next);
    setRevealed(false);
  }

  function reveal() {
    if (!word) return;
    setRevealed((value) => !value);
    setViewed((previous) => previous.includes(word) ? previous : [...previous, word]);
  }

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.warmUp.te} en={T.warmUp.en} back="/" />
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent-wash text-primary"><BookOpen aria-hidden /></span>
        <h2 lang="te" className="min-w-0 wrap-anywhere text-xl font-bold">{story.title}</h2>
      </div>
      {!story.approved ? (
        <Card className="flex flex-col gap-3">
          <BiLabel label={T.review} />
          <LinkBtn href={`/review/${id}`}><BiLabel label={T.review} /></LinkBtn>
        </Card>
      ) : word ? (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <BiLabel label={T.wordsExplored} className="text-sm text-muted" />
              <span className="font-latin text-sm font-bold tabular-nums text-primary-dark">{progress.viewed} / {progress.total}</span>
            </div>
            <div role="progressbar" aria-label={T.wordsExplored.en} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.viewed} className="h-2.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${progress.viewed / progress.total * 100}%` }} />
            </div>
          </div>
          <Card className="flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <BiLabel label={T.wordCard} className="text-sm text-muted" />
              <span className="font-latin text-sm font-bold text-primary-dark">{index + 1} / {words.length}</span>
            </div>
            <button type="button" onClick={reveal} aria-pressed={revealed} aria-label={`${word} · ${T.tapWord.en}`}
              className="relative flex min-h-44 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-read-page px-4 py-6 text-center transition-[background-color,border-color,transform] duration-150 hover:border-primary active:scale-[0.99] sm:min-h-52">
              <span lang="te" className="story-text wrap-anywhere text-primary-dark">{word}</span>
              <span className="flex items-center gap-2 text-primary-dark"><Layers size={20} aria-hidden /><BiLabel label={revealed ? T.close : T.tapWord} className="text-sm" /></span>
            </button>
            {revealed && <WordBreakdown word={word} />}
            <div className="grid grid-cols-2 gap-3">
              <Btn variant="secondary" disabled={index === 0} onClick={() => select(index - 1)}><ArrowLeft size={20} aria-hidden /><BiLabel label={T.back} /></Btn>
              <Btn disabled={index === words.length - 1} onClick={() => select(index + 1)}><BiLabel label={T.next} /><ArrowRight size={20} aria-hidden /></Btn>
            </div>
          </Card>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={T.warmUp.en}>
            {words.map((w, i) => (
              <li key={w}>
                <button type="button" aria-pressed={index === i} onClick={() => { select(i); setRevealed(true); setViewed((previous) => previous.includes(w) ? previous : [...previous, w]); }}
                  className={cn("flex min-h-16 w-full items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center text-xl font-bold wrap-anywhere transition-colors",
                    index === i ? "border-primary bg-accent-wash text-primary-dark" : "border-line bg-surface hover:border-primary")}>
                  <span lang="te">{w}</span>
                  {viewed.includes(w) && <Check size={16} aria-label={T.explored.en} className="shrink-0 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
          {progress.viewed === progress.total && (
            <p role="status" className="flex items-center gap-3 rounded-xl bg-accent-wash p-3 text-primary-dark">
              <Art src={ART.mascot} className="size-14 shrink-0 rounded-xl" /><Check size={22} aria-hidden /><BiLabel label={T.warmupComplete} />
            </p>
          )}
          <Card><ReadLink id={id} groupId={story.groupId} warmup /></Card>
        </>
      ) : (
        <Card className="flex flex-col gap-4">
          <BiLabel label={T.noWarmupWords} />
          <ReadLink id={id} groupId={story.groupId} warmup />
        </Card>
      )}
    </Screen>
  );
}
