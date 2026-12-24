"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { ShareStory } from "@/components/share-story";
import { Btn, LinkBtn } from "@/components/ui";
import { useStory } from "@/components/use-story";
import { T } from "@/lib/i18n";
import { warmupWords } from "@/lib/screens/warmup";
import { cn } from "@/lib/utils";

const SIZES = { A4: "210mm", A5: "148mm" } as const;
const LONG = { A4: "297mm", A5: "210mm" } as const;
type Size = keyof typeof SIZES;

/** Printable page: warm-up words, story, questions. A4 or A5. */
export function PrintScreen({ id }: { id: string }) {
  const story = useStory(id);
  const [size, setSize] = useState<Size>("A4");
  const [landscape, setLandscape] = useState(false);
  const [withQuestions, setWithQuestions] = useState(true);

  if (story === undefined) return <Loading />;
  if (story === null) return <StoryMissing />;

  const warm = warmupWords(story.sentences);

  const seg = (on: boolean) =>
    cn(
      "font-latin flex min-h-12 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150",
      on ? "bg-primary text-white" : "text-muted hover:bg-surface",
    );

  return (
    <div className="min-h-dvh bg-background print:bg-white">
      <style>{`@page { size: ${size}${landscape ? " landscape" : ""}; margin: 12mm; }`}</style>
      <header className="no-print flex items-center gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Back" className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-primary">
          <ArrowLeft aria-hidden />
        </Link>
        <span className="text-xl font-bold tracking-tight text-primary-dark">
          అక్షర <span className="font-latin text-base font-semibold">· Akshar</span>
        </span>
      </header>
      <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-6 p-4 sm:p-6 lg:flex-row lg:gap-8 print:block print:p-0">
      <aside className="no-print flex w-full shrink-0 flex-col gap-6 rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:w-[340px]">
        <div>
          <h1 className="text-2xl font-semibold">
            <BiLabel label={T.print} />
          </h1>
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-latin font-semibold">Paper size</span>
          <div role="radiogroup" aria-label="Paper size" className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-background p-1">
            {(Object.keys(SIZES) as Size[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={size === s} onClick={() => setSize(s)} className={seg(size === s)}>
                {size === s && <Check size={18} aria-hidden />}
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-latin font-semibold">Orientation</span>
          <div role="radiogroup" aria-label="Orientation" className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-background p-1">
            <button type="button" role="radio" aria-checked={!landscape} onClick={() => setLandscape(false)} className={seg(!landscape)}>
              <RectangleVertical size={18} aria-hidden /> Portrait
            </button>
            <button type="button" role="radio" aria-checked={landscape} onClick={() => setLandscape(true)} className={seg(landscape)}>
              <RectangleHorizontal size={18} aria-hidden /> Landscape
            </button>
          </div>
        </div>
        <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 border-y border-line py-2">
          <BiLabel label={T.questions} />
          <input type="checkbox" role="switch" checked={withQuestions} onChange={(event) => setWithQuestions(event.target.checked)} className="peer sr-only" />
          <span aria-hidden className={cn("relative inline-flex h-8 w-14 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-dark", withQuestions ? "bg-primary" : "bg-line")}>
            <span className={cn("absolute top-0.5 size-7 rounded-full bg-surface transition-transform", withQuestions ? "translate-x-[26px]" : "translate-x-0.5")} />
          </span>
        </label>
        <div className="flex flex-col gap-3">
          <Btn className="w-full" onClick={() => window.print()}>
            <Printer size={20} aria-hidden />
            <BiLabel label={T.print} />
          </Btn>
          {story.approved && <ShareStory id={id} />}
          <LinkBtn href="/" variant="secondary" className="w-full">
            <BiLabel label={T.back} />
          </LinkBtn>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col items-center gap-3 print:block">
      <div className="no-print flex w-full items-center justify-between gap-3">
        <BiLabel label={T.printPreview} />
        <span className="font-latin text-sm text-muted">{size} · {landscape ? "Landscape" : "Portrait"}</span>
      </div>
      <article
        className="print-sheet w-full rounded-xl border border-line bg-white p-4 sm:p-8 print:rounded-none print:border-0"
        style={{ maxWidth: landscape ? LONG[size] : SIZES[size] }}
      >
        <h1 lang="te" className="story-text mb-4 text-primary-dark">
          {story.title}
        </h1>
        {warm.length > 0 && <section className="mb-6 rounded-xl border border-line p-3">
          <h2 className="mb-2 text-lg font-bold">
            <BiLabel label={T.warmUp} />
          </h2>
          <p lang="te" className="flex flex-wrap gap-x-5 text-2xl font-bold">
            {warm.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </p>
        </section>}
        <div className="flex flex-col">
          {story.sentences.map((s, i) => (
            <p key={i} lang="te" className="story-text">
              {s}
            </p>
          ))}
        </div>
        {withQuestions && (
        <section className="mt-8 border-t-2 border-line pt-4">
          <h2 className="mb-2 text-lg font-bold">
            <BiLabel label={T.questions} />
          </h2>
          <ol className="list-decimal pl-6">
            {story.questions.map((q, i) => (
              <li key={i} lang="te" className="text-2xl font-bold leading-[1.9]">
                {q}
              </li>
            ))}
          </ol>
        </section>
        )}
      </article>
      </div>
      </div>
    </div>
  );
}
