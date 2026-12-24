"use client";

import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Minus, Plus } from "lucide-react";
import { Listen } from "@/components/listen";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { Art, Btn, Chip, LinkBtn, themeArt } from "@/components/ui";
import { WordBreakdown } from "@/components/word-breakdown";
import { useStory } from "@/components/use-story";
import { T } from "@/lib/i18n";
import { saveLastRead } from "@/lib/offline/store";
import { wordsOf } from "@/lib/sample/data";
import { completedRead, readingPage } from "@/lib/screens/read";
import { cn } from "@/lib/utils";

function Sentence({ text }: { text: string }) {
  const [word, setWord] = useState<number | null>(null);
  const words = wordsOf(text);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex min-h-44 flex-col justify-center gap-4 rounded-3xl border border-line bg-surface p-4 md:min-h-60 md:p-8">
        <p lang="te" className="story-text rounded-2xl bg-read-page px-3 py-6 text-center md:px-8 md:py-8">
          {words.map((w, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <button
                type="button"
                aria-pressed={word === i}
                onClick={() => setWord(word === i ? null : i)}
                className={cn(
                  "min-h-12 min-w-12 max-w-full rounded-lg px-1 wrap-anywhere transition-colors",
                  word === i ? "border border-primary bg-chip text-primary-dark" : "hover:bg-chip/60",
                )}
              >
                {w}
              </button>
            </Fragment>
          ))}
        </p>
      </section>
      <div className="mx-auto w-full max-w-3xl"><WordBreakdown word={word === null ? undefined : words[word]} /></div>
    </div>
  );
}

/** Screen F. One sentence at a time, with a fresh highlight on each page. */
export function ReadScreen({ id }: { id: string }) {
  const story = useStory(id);
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState(0);
  const [scale, setScale] = useState(1);
  const sizes = [1, 1.15, 1.3];

  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!story) return;
    const record = completedRead(story, window.location.hash.slice(1), index);
    if (record) saveLastRead(record).then(() => setSaveFailed(false), () => setSaveFailed(true));
  }, [story, index]);

  function turnPage(next: number | null) {
    if (next === null) return;
    setTurn((n) => n + 1);
    setIndex(next);
  }

  if (story === undefined) return <Loading />;
  if (story === null) return <StoryMissing />;
  const page = readingPage(story.sentences, index);
  if (!page) return <StoryMissing />;

  return (
    <main className="min-h-dvh bg-read-page" style={{ "--reader-scale": scale } as CSSProperties}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <LinkBtn href="/" variant="secondary" aria-label={`${T.close.te} · ${T.close.en}`} className="px-3">
            <ArrowLeft size={22} aria-hidden className="text-primary" />
            <BiLabel label={T.close} className="hidden sm:flex" />
          </LinkBtn>
          <span className="hidden items-center gap-2 text-lg font-bold tracking-tight text-primary-dark md:flex">
            <BookOpen size={22} aria-hidden className="text-primary" />
            అక్షర <span className="font-latin">· Akshar</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="sr-only"><BiLabel label={T.textSize} /></span>
          <Btn variant="secondary" className="size-12 px-0" aria-label={T.smallerText.en} disabled={scale === sizes[0]} onClick={() => setScale(sizes[Math.max(0, sizes.indexOf(scale) - 1)])}><Minus size={20} aria-hidden /></Btn>
          <span className="font-latin text-sm font-bold text-primary-dark">Aa</span>
          <Btn variant="secondary" className="size-12 px-0" aria-label={T.largerText.en} disabled={scale === sizes[sizes.length - 1]} onClick={() => setScale(sizes[Math.min(sizes.length - 1, sizes.indexOf(scale) + 1)])}><Plus size={20} aria-hidden /></Btn>
        </div>
      </header>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
        <div className="flex items-center gap-4">
          <span className="size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-warm">
            <Art src={themeArt(story.theme)} className="size-full" />
          </span>
          <h1 lang="te" className="min-w-0 wrap-anywhere text-reader-title font-bold">
            {story.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div role="progressbar" aria-label="Story reading progress" aria-valuemin={0} aria-valuemax={story.sentences.length} aria-valuenow={index + 1} className="h-2.5 flex-1 overflow-hidden rounded-full bg-warm">
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${(index + 1) / story.sentences.length * 100}%` }} />
          </div>
          <Chip className="font-latin text-sm">{index + 1} / {story.sentences.length}</Chip>
        </div>
        <div key={index} className="lesson-enter" aria-live="polite" aria-atomic="true">
          <Sentence key={index} text={page.sentence} />
        </div>
        {saveFailed && <div role="alert"><BiLabel label={T.saveError} align="center" /></div>}
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
          {story.approved && <Listen turn={turn} id={id} sentences={story.sentences} onSentence={setIndex} />}
          <div className="grid w-full grid-cols-2 gap-3 md:gap-6">
          <Btn
            variant="secondary"
            className="min-h-20 px-2 text-xl md:min-h-24 md:text-2xl"
            disabled={page.previous === null}
            onClick={() => turnPage(page.previous)}
          >
            <ArrowLeft size={28} aria-hidden />
            <BiLabel label={T.back} align="center" />
          </Btn>
          <Btn
            className="min-h-20 px-2 text-xl md:min-h-24 md:text-2xl"
            disabled={page.next === null}
            onClick={() => turnPage(page.next)}
          >
            <BiLabel label={T.next} align="center" />
            <ArrowRight size={28} aria-hidden />
          </Btn>
        </div>
        </div>
      </div>
    </main>
  );
}
