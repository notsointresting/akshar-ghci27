"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, Hand, Save, User, X, XCircle } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { Btn, Card, LinkBtn, PageHead, Screen, SectionHead } from "@/components/ui";
import { useStory, type LoadedStory } from "@/components/use-story";
import { T } from "@/lib/i18n";
import { saveProfile } from "@/lib/offline/store";
import { CHILDREN, getGroup } from "@/lib/sample/data";
import { checkTotals, checkWords, partLabel, readingProfile, type ReadingMark } from "@/lib/screens/assessment";
import { childCodes } from "@/lib/screens/group";
import { cn } from "@/lib/utils";

export function ReadingCheckScreen({ id }: { id: string }) {
  const story = useStory(id);
  const [child, setChild] = useState<string>();
  if (story === undefined) return <Loading />;
  if (!story) return <StoryMissing />;

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.readingCheck.te} en="Reading assessment" back="/" />
      <Card className="flex flex-col gap-3">
        <span className="font-latin text-xs font-medium text-muted">{getGroup(story.groupId).en}</span>
        <div className="flex items-center gap-3 border-t border-line/60 pt-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
            <BookOpen size={22} aria-hidden />
          </span>
          <p lang="te" className="text-xl font-semibold">{story.title}</p>
        </div>
      </Card>
      {!story.approved ? (
        <LinkBtn href={`/review/${id}`}><BiLabel label={T.review} /></LinkBtn>
      ) : (
        <>
          <SectionHead te={T.selectChild.te} en={T.selectChild.en} />
          <div role="group" aria-label={T.selectChild.en} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {childCodes(story.groupId, CHILDREN).map((code) => (
              <Btn key={code} aria-pressed={child === code} className="font-latin min-h-14 px-3"
                variant={child === code ? "primary" : "secondary"} onClick={() => setChild(code)}>
                <User size={18} aria-hidden />
                {code}
              </Btn>
            ))}
          </div>
          {child && <WordCheck key={child} story={story} code={child} />}
        </>
      )}
      <LinkBtn href="/" variant="ghost"><BiLabel label={T.today} /></LinkBtn>
    </Screen>
  );
}

function WordCheck({ story, code }: { story: LoadedStory; code: string }) {
  const [byWord, setByWord] = useState<Record<number, ReadingMark>>({});
  const [excluded, setExcluded] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const words = checkWords(story.sentences);
  const marked = Object.keys(byWord).length;
  const marks = marked === words.length ? words.map((_, i) => byWord[i]) : [];
  const profile = readingProfile(story, code, marks, 0);
  const totals = checkTotals(Object.values(byWord));

  function mark(i: number, m: ReadingMark) {
    setByWord({ ...byWord, [i]: m });
    setExcluded([]);
    setStatus("idle");
  }

  async function save() {
    const selected = readingProfile(story, code, marks, now(), excluded);
    if (!selected) return;
    setStatus("saving");
    try {
      await saveProfile(selected);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  if (status === "saved") return (
    <Card className="flex flex-col gap-3">
      <p role="status" className="flex items-center gap-2 font-semibold text-mark-right">
        <CheckCircle2 aria-hidden /><BiLabel label={T.checkSaved} />
      </p>
      {profile && profile.practiceParts.length > 0 && (
        <LinkBtn href={`/practice/${code}`} className="min-h-14">
          <Hand size={20} aria-hidden /><BiLabel label={T.practiseNow} />
        </LinkBtn>
      )}
      <LinkBtn href="/make" variant="secondary"><BiLabel label={T.make} /></LinkBtn>
    </Card>
  );

  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <BiLabel label={T.wordsMarked} className="text-sm text-muted" />
            <span role="status" className="font-latin text-sm font-bold text-primary-dark">{marked} / {words.length}</span>
          </div>
          {words.length > 0 && <div role="progressbar" aria-label={T.wordsMarked.en} aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={marked} className="h-2.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${marked / words.length * 100}%` }} />
          </div>}
          <div className="grid grid-cols-2 gap-2">
            <span className="flex items-center justify-between gap-2 rounded-xl border border-line bg-background p-3 text-mark-right"><BiLabel label={T.right} className="text-sm" /><strong className="font-latin text-xl tabular-nums">{totals.right}</strong></span>
            <span className="flex items-center justify-between gap-2 rounded-xl border border-line bg-background p-3 text-mark-notyet"><BiLabel label={T.notYet} className="text-sm" /><strong className="font-latin text-xl tabular-nums">{totals.notyet}</strong></span>
          </div>
        </div>
        <ol className="flex flex-col divide-y divide-line/60">
          {words.map((w, i) => (
            <li key={i} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <span lang="te" className="text-2xl font-semibold wrap-anywhere">{w}</span>
              <span className="grid grid-cols-2 gap-2" role="group" aria-label={w}>
                <button type="button" aria-pressed={byWord[i] === "right"} disabled={status === "saving"} onClick={() => mark(i, "right")}
                  className={cn(markBtn, byWord[i] === "right" ? "border-2 border-mark-right bg-green-50 text-mark-right" : "border-line text-muted")}>
                  <CheckCircle2 size={20} aria-hidden /><BiLabel label={T.right} className="text-sm" />
                </button>
                <button type="button" aria-pressed={byWord[i] === "notyet"} disabled={status === "saving"} onClick={() => mark(i, "notyet")}
                  className={cn(markBtn, byWord[i] === "notyet" ? "border-2 border-mark-notyet bg-red-50 text-mark-notyet" : "border-line text-muted")}>
                  <XCircle size={20} aria-hidden /><BiLabel label={T.notYet} className="text-sm" />
                </button>
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {profile && profile.practiceParts.length > 0 && (
        <Card className="flex flex-col gap-3">
          <fieldset disabled={status === "saving"}>
            <legend className="mb-1"><BiLabel label={T.practiceLetters} /></legend>
            <p className="mb-3 font-latin text-xs text-muted">Letters from the words marked not yet. Tap one to leave it out.</p>
            <div className="flex flex-wrap gap-2">
              {profile.practiceParts.map((part) => {
                const on = !excluded.includes(part);
                return (
                  <button key={part} type="button" lang="te" aria-pressed={on}
                    onClick={() => setExcluded(on ? [...excluded, part] : excluded.filter((p) => p !== part))}
                    className={cn("flex min-h-12 min-w-16 items-center justify-center gap-1.5 rounded-lg border px-3 text-2xl transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98]",
                      on ? "border-line/60 bg-warm text-warm-ink" : "border-line bg-surface text-muted line-through")}>
                    {partLabel(part)}{on && <X size={16} aria-hidden />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </Card>
      )}
      {status === "error" && <p role="alert"><BiLabel label={T.marksUnavailable} /></p>}
      <Btn className="min-h-14 w-full" aria-busy={status === "saving"} disabled={!profile || status === "saving"} onClick={save}>
        <Save size={20} aria-hidden /><BiLabel label={T.saveCheck} />
      </Btn>
    </>
  );
}

const markBtn = "flex min-h-12 items-center gap-1.5 rounded-xl border bg-surface px-3 transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98]";
const now = () => Date.now();
