"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Check, Loader2, X } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { useOnline } from "@/components/offline-chip";
import { Btn, Card, PageHead, Screen } from "@/components/ui";
import { T, type Bi } from "@/lib/i18n";
import { saveOwnLesson } from "@/lib/offline/store";
import { keepLesson } from "@/lib/offline/warm";
import { LESSON_GROUPS } from "@/lib/screens/lesson";
import { MAX_PAGES, shrinkPhoto } from "@/lib/screens/photo";
import type { Lesson as Outline } from "@/lib/story/lesson-lines";

const ERRORS: Record<string, Bi> = {
  unauthorized: T.makeSignInError,
  daily_limit: T.makeLimitError,
  providers_busy: T.makeBusyError,
  model_not_configured: T.makeConfigError,
  unreadable: T.photoError,
};
class LessonError extends Error {}

async function ask<R>(body: object): Promise<R> {
  const res = await fetch("/api/lesson", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(295_000),
  });
  const reply = await res.json().catch(() => null);
  if (!res.ok || !reply) throw new LessonError(reply?.error ?? "generation_failed");
  return reply;
}
const message = (e: unknown) => (e instanceof LessonError ? ERRORS[e.message] ?? T.makeProviderError : T.makeError);

const field = "w-full rounded-xl border border-line bg-background px-4 py-3 text-lg";

/** Photo or typed summary, then the five parts to confirm, then each group's lines. */
export function NewLesson() {
  const router = useRouter();
  const online = useOnline();
  const camera = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [outline, setOutline] = useState<Outline>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi>();
  // Each finished group is kept, so trying again asks only for the ones that failed.
  const [done, setDone] = useState<Record<string, { model: string; lines: string[][] }>>({});

  async function addPages(files: File[]) {
    setError(undefined);
    try {
      const added = await Promise.all(files.map(shrinkPhoto));
      setPages((old) => [...old, ...added].slice(0, MAX_PAGES));
    } catch {
      setError(T.photoError);
    }
  }

  async function find(source: { images: string[] } | { text: string }) {
    setBusy(true);
    setError(undefined);
    try {
      setOutline(await ask<Outline>({ step: "parts", ...source }));
      setDone({});
    } catch (e) {
      setError(message(e));
    }
    setBusy(false);
  }

  function edit(change: Partial<Outline>) {
    setOutline((o) => o && { ...o, ...change });
    setDone({});
  }

  async function write(lesson: Outline) {
    setBusy(true);
    setError(undefined);
    const finished = { ...done };
    let failure: unknown;
    await Promise.all(LESSON_GROUPS.filter((g) => !finished[g.id]).map(async (g) => {
      try {
        finished[g.id] = await ask({ step: "lines", lesson, group: g.id });
        setDone((d) => ({ ...d, [g.id]: finished[g.id] }));
      } catch (e) {
        failure = e;
      }
    }));
    if (failure) {
      setError(message(failure));
      setBusy(false);
      return;
    }
    const id = `own-${crypto.randomUUID()}`;
    try {
      await saveOwnLesson({
        id, title: lesson.title, book: "", checked: false,
        models: [...new Set(LESSON_GROUPS.map((g) => finished[g.id].model.replace("gemini:", "")))],
        parts: lesson.parts.map((what, p) => ({ what, lines: LESSON_GROUPS.map((g) => finished[g.id].lines[p]) })),
      });
      keepLesson(id).catch(() => undefined);
      router.push(`/lesson/${id}`);
    } catch {
      setError(T.saveError);
      setBusy(false);
    }
  }

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.newLesson.te} en={T.newLesson.en} back="/lesson" />
      {!outline ? (
        <Card className="flex flex-col gap-4">
          <input ref={camera} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              void addPages(files);
            }} />
          <Btn className="min-h-16" variant={pages.length ? "secondary" : "primary"} disabled={busy || !online || pages.length >= MAX_PAGES} onClick={() => camera.current?.click()}><Camera size={24} aria-hidden /><BiLabel label={T.photoPage} /></Btn>
          {pages.length > 0 && (
            <>
              <ul className="flex flex-wrap gap-3">
                {pages.map((page, i) => (
                  <li key={i} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`data:image/jpeg;base64,${page}`} alt={`Page ${i + 1}`} className="h-32 rounded-lg border border-line" />
                    <button type="button" aria-label={`Remove page ${i + 1}`} disabled={busy} onClick={() => setPages(pages.filter((_, k) => k !== i))}
                      className="absolute right-0 top-0 flex size-12 items-start justify-end p-1"><X size={24} aria-hidden className="rounded-full bg-surface text-mark-notyet" /></button>
                  </li>
                ))}
              </ul>
              <Btn className="min-h-14" disabled={busy || !online} onClick={() => find({ images: pages })}><BiLabel label={T.findParts} align="center" /></Btn>
            </>
          )}
          <p className="rounded-xl bg-warm p-3"><BiLabel label={T.photoNote} /></p>
          <label htmlFor="lesson-text" className="border-t border-line pt-4"><BiLabel label={T.typeLesson} /></label>
          <textarea id="lesson-text" rows={6} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} className={field} />
          <Btn variant="secondary" className="min-h-14" disabled={busy || !online || text.trim().length < 20} onClick={() => find({ text })}><BiLabel label={T.findParts} align="center" /></Btn>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4">
          <BiLabel label={T.checkParts} className="text-lg" />
          <label className="flex flex-col gap-1"><BiLabel label={T.lessonName} />
            <input value={outline.title} maxLength={80} disabled={busy} onChange={(e) => edit({ title: e.target.value })} className={field} />
          </label>
          {outline.parts.map((part, i) => (
            <label key={i} className="flex flex-col gap-1">
              <span className="font-bold"><span lang="te">{T.part.te}</span> {i + 1}</span>
              <textarea rows={3} value={part} maxLength={400} disabled={busy} className={field}
                onChange={(e) => edit({ parts: outline.parts.map((p, k) => (k === i ? e.target.value : p)) })} />
            </label>
          ))}
          <Btn className="min-h-14" aria-busy={busy} disabled={busy || !online || !outline.title.trim() || outline.parts.some((p) => !p.trim())} onClick={() => write(outline)}>
            <BiLabel label={T.writeLines} align="center" />
          </Btn>
          <Btn variant="ghost" disabled={busy} onClick={() => setOutline(undefined)}><BiLabel label={T.back} align="center" /></Btn>
        </Card>
      )}
      {busy && (
        <Card role="status" className="flex flex-col gap-3">
          <span className="flex items-center gap-3"><Loader2 className="shrink-0 animate-spin text-primary" aria-hidden /><BiLabel label={outline ? T.writingLines : T.reading} /></span>
          {outline && LESSON_GROUPS.map((g) => (
            <span key={g.id} className="flex items-center gap-2">{done[g.id] ? <Check size={20} className="text-mark-right" aria-label="Done" /> : <span className="size-5" aria-label="Writing" />}<BiLabel label={g} /></span>
          ))}
        </Card>
      )}
      {!online && <p role="status"><BiLabel label={T.offline} /></p>}
      {error && <p role="alert" className="text-mark-notyet"><BiLabel label={error} /></p>}
    </Screen>
  );
}
