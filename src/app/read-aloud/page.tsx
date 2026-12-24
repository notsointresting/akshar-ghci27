"use client";

import { useState, useSyncExternalStore } from "react";
import { BiLabel } from "@/components/bi";
import { useOnline } from "@/components/offline-chip";
import { Btn, Card, PageHead, Screen, SectionHead } from "@/components/ui";
import { T, type Bi } from "@/lib/i18n";
import { THEMES } from "@/lib/sample/data";
import type { Grade, ReadAloudStory } from "@/lib/story/read-aloud";

type Saved = ReadAloudStory & { grade: Grade; approved: boolean };

// The last story stays on this device, so a reload or a dropped network does not lose it.
const KEY = "akshar-read-aloud";
const listeners = new Set<() => void>();
let memory: string | null = null;
// What this tab wrote wins, so a full or blocked storage still shows the new story.
const read = () => {
  try { return memory ?? localStorage.getItem(KEY); } catch { return memory; }
};
const saved = (raw: string | null): Saved | undefined => {
  try {
    const story = raw ? JSON.parse(raw) : undefined;
    return Array.isArray(story?.sentences) ? story : undefined;
  } catch {
    return undefined;
  }
};
const write = (story: Saved) => {
  memory = JSON.stringify(story);
  try { localStorage.setItem(KEY, memory); } catch { /* private mode: kept until reload */ }
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const ERRORS: Record<string, Bi> = {
  unauthorized: T.makeSignInError,
  daily_limit: T.makeLimitError,
  providers_busy: T.makeBusyError,
  model_not_configured: T.makeConfigError,
};

/** A story the teacher reads aloud. It is not letter-checked and stays out of the children's screens. */
export default function ReadAloud() {
  const online = useOnline();
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const story = saved(raw);
  const [grade, setGrade] = useState<Grade>(1);
  const [theme, setTheme] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi>();

  async function make() {
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch("/api/read-aloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade, theme: theme.trim() }),
        signal: AbortSignal.timeout(85_000),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(body?.sentences)) setError(ERRORS[body?.error] ?? T.makeProviderError);
      else write({ ...(body as ReadAloudStory), grade, approved: false });
    } catch {
      setError(T.makeError);
    }
    setBusy(false);
  }

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.readAloud.te} en={T.readAloud.en} back="/make" />
      <p className="rounded-xl border border-mark-partly bg-warm p-3"><BiLabel label={T.readAloudNote} /></p>

      <Card className="flex flex-col gap-4">
        <SectionHead te={T.classLevel.te} en={T.classLevel.en} />
        <div className="flex gap-2">
          {([1, 2, 3] as const).map((g) => (
            <Btn key={g} className="flex-1 font-latin" variant={g === grade ? "primary" : "secondary"} aria-pressed={g === grade} onClick={() => setGrade(g)}>{g}</Btn>
          ))}
        </div>
        <label className="flex flex-col gap-2">
          <BiLabel label={T.theme} />
          <input value={theme} onChange={(e) => setTheme(e.target.value)} maxLength={120} className="min-h-14 w-full rounded-xl border border-line bg-background px-4 text-lg" />
        </label>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => <Btn key={t.id} variant="secondary" onClick={() => setTheme(t.te)}><BiLabel label={t} /></Btn>)}
        </div>
        <Btn className="min-h-14" disabled={busy || !online || !theme.trim()} aria-busy={busy} onClick={make}>
          <BiLabel label={busy ? T.making : story ? T.anotherStory : T.makeNow} align="center" />
        </Btn>
        {!online && <p role="status"><BiLabel label={T.offline} /></p>}
        {error && <p role="alert" className="text-mark-notyet"><BiLabel label={error} /></p>}
      </Card>

      {story && !busy && (
        <Card className="flex flex-col gap-4">
          <SectionHead te={T.readAloud.te} en={`Class ${story.grade} · ${story.approved ? "approved" : "check before reading"}`} />
          <h2 lang="te" className="wrap-anywhere text-reader-title font-bold text-primary-dark">{story.title}</h2>
          <div lang="te" className="flex flex-col gap-3 text-2xl leading-relaxed">
            {story.sentences.map((s, i) => <p key={i}>{s}</p>)}
          </div>
          <p className="rounded-xl bg-accent-wash p-3 text-xl">
            <span lang="te" className="font-bold">{T.moral.te}: </span><span lang="te">{story.moral}</span>
          </p>
          {!story.approved && <Btn onClick={() => write({ ...story, approved: true })}><BiLabel label={T.approve} align="center" /></Btn>}
        </Card>
      )}
    </Screen>
  );
}
