"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Printer, X } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { Say } from "@/components/say";
import { Btn, LinkBtn, Screen } from "@/components/ui";
import { useLesson } from "@/components/use-lesson";
import { T } from "@/lib/i18n";
import { LESSON_GROUPS, type Lesson, type LessonGroup, type LessonLines } from "@/lib/screens/lesson";
import { cn } from "@/lib/utils";

/** Chalk colours. The group's name is always written too, so colour is never the only sign. */
const CHALK: Record<LessonGroup["id"], string> = {
  yellow: "border-amber-300 text-amber-200",
  blue: "border-sky-300 text-sky-200",
  green: "border-emerald-300 text-emerald-200",
};

/** One part at a time, large, for the teacher to copy on the blackboard. No menus. */
export function BoardScreen({ id }: { id: string }) {
  const loaded = useLesson(id);
  if (loaded === undefined) return <Loading />;
  if (!loaded) return <StoryMissing />;
  const { lesson, approved: lines } = loaded;
  if (!lines) return (
    <Screen className="max-w-xl items-center py-16 text-center">
      <BiLabel label={T.approveFirst} align="center" className="text-xl" />
      <LinkBtn href={`/lesson/${id}`}><span lang="te">{lesson.title}</span></LinkBtn>
    </Screen>
  );
  return <Board lesson={lesson} lines={lines} />;
}

function Board({ lesson, lines }: { lesson: Lesson; lines: LessonLines }) {
  const [part, setPart] = useState(0);
  const last = lesson.parts.length - 1;
  const step = "min-h-14 border-white/40 bg-transparent text-white hover:bg-white/10";
  return (
    <>
      <main className="no-print flex min-h-dvh flex-col gap-5 bg-[#12312b] p-4 text-white sm:p-8">
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 lang="te" className="wrap-anywhere text-xl font-bold sm:text-2xl">{lesson.title}</h1>
            <p aria-live="polite" className="font-latin text-sm text-white/80"><span lang="te" className="font-sans">{T.part.te}</span> · Part {part + 1} of {last + 1}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Btn variant="secondary" className={cn(step, "px-4")} aria-label={T.print.en} onClick={() => window.print()}><Printer size={22} aria-hidden /></Btn>
            <Link href={`/lesson/${lesson.id}`} aria-label={T.close.en} className="flex size-14 items-center justify-center rounded-xl border border-white/40"><X size={24} aria-hidden /></Link>
          </div>
        </header>
        <p className="text-sm leading-relaxed text-white/80 sm:text-base">{lesson.parts[part].what}</p>
        <ul key={part} className="lesson-enter flex flex-1 flex-col justify-center gap-5">
          {LESSON_GROUPS.map((group, g) => (
            <li key={group.id} className={cn("border-l-4 pl-4", CHALK[group.id])}>
              <p className="text-sm"><span lang="te" className="font-bold">{group.te}</span> <span lang="en" className="font-latin opacity-80">· {group.en}</span></p>
              {lines[part][g] ? (
                <Say text={lines[part][g]} className="justify-between border-0 bg-transparent px-0 text-left [&_svg]:text-current">
                  <span lang="te" className="wrap-anywhere text-[clamp(1.75rem,7vw,4rem)] font-bold leading-snug">{lines[part][g]}</span>
                </Say>
              ) : <p className="py-3 text-2xl" aria-label="Listens to this part">–</p>}
            </li>
          ))}
        </ul>
        <nav aria-label="Parts" className="grid grid-cols-2 gap-3">
          <Btn variant="secondary" className={step} disabled={part === 0} onClick={() => setPart(part - 1)}><ArrowLeft size={22} aria-hidden /><BiLabel label={T.back} /></Btn>
          <Btn variant="secondary" className={step} disabled={part === last} onClick={() => setPart(part + 1)}><BiLabel label={T.next} /><ArrowRight size={22} aria-hidden /></Btn>
        </nav>
      </main>
      <article className="print-sheet hidden print:block">
        <style>{"@page { size: A4; margin: 12mm; }"}</style>
        <h1 lang="te" className="text-2xl font-bold">{lesson.title}</h1>
        <p className="font-latin mb-3 text-sm">{lesson.book}</p>
        <ol>
          {lines.map((row, p) => (
            <li key={p} className="mb-4 break-inside-avoid border-t border-black pt-2">
              <p className="text-xs">{p + 1}. {lesson.parts[p].what}</p>
              {LESSON_GROUPS.map((group, g) => row[g] && (
                <p key={group.id} className="flex items-baseline gap-3"><span lang="te" className="w-32 shrink-0 text-xs">{group.te}</span><span lang="te" className="text-2xl font-bold leading-relaxed">{row[g]}</span></p>
              ))}
            </li>
          ))}
        </ol>
      </article>
    </>
  );
}
