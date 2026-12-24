"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Circle, Loader2, ShieldCheck, Users } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Art, Btn, Card, LetterTile, PageHead, Screen, SectionHead, themeArt } from "@/components/ui";
import { T, type Bi } from "@/lib/i18n";
import { latestProfiles, saveDraft } from "@/lib/offline/store";
import { CHILDREN, GROUPS, THEMES, getGroup } from "@/lib/sample/data";
import { partLabel, practiceFor, type ReadingProfile } from "@/lib/screens/assessment";
import { DraftRequestError, manualDraft, requestDraft, storyRequest } from "@/lib/screens/make";
import { buildPrompt } from "@/lib/story/prompt";
import { StoryParseError } from "@/lib/story/parse";
import { cn } from "@/lib/utils";
import { learnedLetters } from "@/lib/screens/group";
import { useOnline } from "@/components/offline-chip";

const STEP_LABELS = [T.group, T.theme, T.review];

/** Screen B. Stepper: group, theme, make. */
export default function Make() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ReadingProfile[]>();
  const [selectedGroup, setGroup] = useState<string>();
  const [child, setChild] = useState<string>();
  const groupId = selectedGroup ?? profiles?.[0]?.groupId ?? GROUPS[0].id;
  const profile = practiceFor(profiles ?? [], groupId, child);
  const options = profiles?.filter((p) => p.groupId === groupId && p.practiceParts.length);
  const [theme, setTheme] = useState<string>(THEMES[0].id);
  const [step, setStep] = useState(0);
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Bi>();
  const group = getGroup(groupId);
  const [manual, setManual] = useState(false);
  const [raw, setRaw] = useState("");
  const [copied, setCopied] = useState(false);
  const [manualError, setManualError] = useState<Bi>();
  const req = storyRequest(group, theme, profile?.practiceParts);
  const prompt = buildPrompt(req);

  async function importStory() {
    setManualError(undefined);
    let draft;
    try { draft = manualDraft(raw, req, groupId, crypto.randomUUID()); }
    catch (e) {
      setManualError(e instanceof StoryParseError ? T.manualFormatError : T.manualReadabilityError);
      return;
    }
    setBusy(true);
    try { await saveDraft(draft); router.push(`/review/${draft.id}`); }
    catch { setManualError(T.saveError); setBusy(false); }
  }

  useEffect(() => {
    let active = true;
    latestProfiles().then(
      (rows) => { if (active) setProfiles(rows); },
      () => { if (active) setProfiles([]); },
    );
    return () => { active = false; };
  }, []);

  async function run() {
    if (busy) return;
    setError(undefined);
    setBusy(true);
    try {
      const draft = await requestDraft(req, groupId, crypto.randomUUID());
      try {
        await saveDraft(draft);
      } catch {
        setError(T.saveError);
        setBusy(false);
        return;
      }
      router.push(`/review/${draft.id}`);
    } catch (e) {
      if (e instanceof DraftRequestError) {
        setError({
          unauthorized: T.makeSignInError,
          bad_request: T.makeInputError,
          not_readable: T.makeReadabilityError,
          model_not_configured: T.makeConfigError,
          generation_failed: T.makeProviderError,
          daily_limit: T.makeLimitError,
          too_few_letters: T.makeEarlyError,
          providers_busy: T.makeBusyError,
        }[e.code]);
      } else {
        setError(T.makeError);
      }
      setBusy(false);
    }
  }

  const selectedTheme = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.make.te} en={T.make.en} back="/" />

      <ol aria-label="Story creation steps" className="grid grid-cols-3 gap-2">
        {STEP_LABELS.map((label, i) => (
          <li key={label.en} aria-current={step === i ? "step" : undefined} className="flex min-w-0 flex-col gap-2">
            <div aria-hidden className={cn("h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-line")} />
            <div className={cn("flex items-center gap-2", i <= step ? "text-primary-dark" : "text-muted")}>
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full font-latin text-xs font-bold", i <= step ? "bg-primary text-white" : "bg-chip text-muted")}>
                {i < step ? <Check size={16} aria-hidden /> : i + 1}
              </span>
              <BiLabel label={label} className="text-xs sm:text-sm" />
            </div>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <Link href="/read-aloud" className="rounded-2xl border border-line bg-surface p-4 hover:border-primary">
            <BiLabel label={T.readAloud} />
          </Link>
          <section className="flex flex-col gap-3" aria-label={T.group.en}>
            <SectionHead te={T.group.te} en={T.group.en} />
            <div className="grid gap-3 sm:grid-cols-2">
              {GROUPS.map((g) => (
                <Choice key={g.id} name="group" selected={g.id === groupId} onClick={() => { setGroup(g.id); setChild(undefined); }}>
                  <span className="flex items-center gap-3">
                    <Users size={25} className="text-primary" aria-hidden />
                    <span className="flex flex-col gap-1"><BiLabel label={g} />
                      <span className="font-latin text-xs text-muted">{CHILDREN.filter((c) => c.groupId === g.id).length} children · {learnedLetters(g).length} learned letters &amp; signs</span>
                    </span>
                  </span>
                </Choice>
              ))}
            </div>
          </section>
          {!!options?.length && (
            <section className="flex flex-col gap-2">
              <SectionHead te={T.practiceLetters.te} en={T.practiceLetters.en} />
              <div className="flex flex-wrap gap-2">
                <Btn aria-pressed={!profile?.practiceParts.length}
                  variant={profile?.practiceParts.length ? "secondary" : "primary"} onClick={() => setChild("")}>
                  <BiLabel label={T.group} align="center" />
                </Btn>
                {options.map((p) => (
                  <Btn key={p.childCode} aria-pressed={profile === p} className="font-latin px-3"
                    variant={profile === p ? "primary" : "secondary"} onClick={() => setChild(p.childCode)}>
                    {profile === p && <Check size={18} aria-hidden />}{p.childCode}
                  </Btn>
                ))}
              </div>
              {!!profile?.practiceParts.length && (
                <div className="flex flex-wrap gap-2">
                  {profile.practiceParts.map((part) => (
                    <LetterTile key={part} className="border-primary">{partLabel(part)}</LetterTile>
                  ))}
                </div>
              )}
            </section>
          )}
          <Card className="flex flex-col gap-3">
            <SectionHead te={T.learnedLetters.te} en={`${learnedLetters(group).length} letters & signs`} />
            <div className="flex flex-wrap gap-2">
              {learnedLetters(group).map((c) => <LetterTile key={c}>{c}</LetterTile>)}
            </div>
          </Card>
        </>
      )}

      {step === 1 && (
        <section className="flex flex-col gap-3">
          <SectionHead te={T.theme.te} en={T.theme.en} />
          <div className="grid gap-3 sm:grid-cols-3">
            {THEMES.map((t) => {
              return (
                <Choice key={t.id} name="theme" selected={t.id === theme} onClick={() => setTheme(t.id)}>
                  <span className="flex items-center gap-3 sm:flex-col sm:items-start">
                    <Art src={themeArt(t.id)} className="size-20 rounded-xl bg-warm sm:aspect-square sm:h-auto sm:w-full" />
                    <BiLabel label={t} />
                  </span>
                </Choice>
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && (
        <>
          <Card className="flex flex-col gap-4">
            <SectionHead te={T.review.te} en={T.review.en} />
            <div className="flex items-center gap-3 rounded-xl bg-accent-wash p-3">
              <span className="flex size-12 items-center justify-center rounded-lg bg-surface text-primary"><Users size={24} aria-hidden /></span>
              <BiLabel label={group} className="text-lg" />
              <span className="ml-auto font-latin text-xs font-medium text-muted">{learnedLetters(group).length} letters &amp; signs</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-background p-3">
              <Art src={themeArt(theme)} className="size-12 rounded-lg bg-warm" />
              <BiLabel label={selectedTheme} className="text-lg" />
            </div>
            {!!profile?.practiceParts.length && (
              <div className="flex flex-col gap-2">
                <BiLabel label={T.practiceLetters} />
                <div className="flex flex-wrap gap-2">{profile.practiceParts.map((part) => <LetterTile key={part}>{partLabel(part)}</LetterTile>)}</div>
              </div>
            )}
          </Card>
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-accent-wash p-4">
            <ShieldCheck size={24} aria-hidden className="mt-0.5 shrink-0 text-primary" />
            <p className="font-latin text-sm text-muted">The checker tests every word before the story reaches Review.</p>
          </div>
          {busy && (
            <Card className="flex flex-col gap-3" role="status" aria-live="polite">
              <div className="flex items-center gap-3 text-primary-dark">
                <Loader2 className="shrink-0 animate-spin" size={26} aria-hidden />
                <BiLabel label={T.making} className="text-lg" />
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-chip"><div className="h-full w-1/3 animate-pulse rounded-full bg-primary" /></div>
              <p className="font-latin text-xs text-muted">Waiting for the AI service and readability check. Keep this screen open.</p>
            </Card>
          )}
          {!online && !busy && <div role="status" className="rounded-xl border border-mark-partly bg-warm p-3"><BiLabel label={T.offline} /><p className="font-latin text-sm">Automatic AI needs internet. You can import and check a story offline.</p></div>}
          {error && (
            <div role="alert" className="rounded-xl border border-mark-notyet/40 bg-surface p-3 text-mark-notyet">
              <BiLabel label={error} />
              {error === T.makeEarlyError && (
                <div className="mt-2 flex flex-wrap gap-2 text-foreground">
                  {req.wordBank.slice(0, 12).map((word) => <LetterTile key={word}>{word}</LetterTile>)}
                </div>
              )}
              {error !== T.makeEarlyError && (
                <Link href="/settings/ai" className="mt-2 block font-latin text-sm font-semibold underline">Check AI providers in Settings</Link>
              )}
            </div>
          )}
          <Card className="flex flex-col gap-3">
            <Btn variant="secondary" disabled={busy} aria-expanded={manual} onClick={() => setManual(!manual)}><BiLabel label={T.manualStory} /></Btn>
            {manual && <>
              <p className="font-latin text-sm text-muted">Copy this prompt to your preferred AI chat, then paste its JSON reply below. You can also write your own JSON. Do not include real child or classroom details.</p>
              <textarea aria-label="AI story prompt" className="min-h-28 w-full rounded-xl border border-line bg-background p-3 font-latin text-sm" readOnly value={prompt.system + "\n\n" + prompt.user} onFocus={(e) => e.target.select()} />
              <Btn variant="secondary" disabled={busy} onClick={async () => { try { await navigator.clipboard.writeText(prompt.system + "\n\n" + prompt.user); setCopied(true); } catch { setCopied(false); } }}><BiLabel label={T.copyPrompt} /></Btn>
              {copied && <p role="status" className="font-latin text-sm text-primary">Prompt copied.</p>}
              <label className="flex flex-col gap-2 font-latin text-sm font-medium">Story JSON
                <textarea className="min-h-40 w-full rounded-xl border border-line bg-background p-3" value={raw} onChange={(e) => { setRaw(e.target.value); setManualError(undefined); }} maxLength={32000} placeholder={'{"title":"…","sentences":["…"],"questions":["…"]}'} disabled={busy} />
              </label>
              {manualError && <div role="alert" className="text-mark-notyet"><BiLabel label={manualError} /></div>}
              <Btn disabled={busy || !raw.trim() || !profiles} onClick={importStory}><ShieldCheck size={20} aria-hidden /><BiLabel label={T.checkStory} /></Btn>
            </>}
          </Card>
        </>
      )}

      <div className="flex flex-wrap gap-3 rounded-2xl border border-line bg-surface p-3">
        {step > 0 && <Btn variant="secondary" disabled={busy} className="min-h-14" onClick={() => { setStep(step - 1); setError(undefined); setManualError(undefined); setCopied(false); setRaw(""); }}><ArrowLeft size={20} aria-hidden /><BiLabel label={T.back} /></Btn>}
        {step < 2
          ? <Btn className="min-h-14 flex-1" disabled={!profiles} onClick={() => { setGroup(groupId); setStep(step + 1); }}><BiLabel label={T.next} /><ArrowRight size={20} aria-hidden /></Btn>
          : <Btn className="min-h-14 flex-1" disabled={busy || !profiles || !online} aria-busy={busy} onClick={run}><BookOpen size={22} aria-hidden /><BiLabel label={T.makeNow} /></Btn>}
      </div>
    </Screen>
  );
}

function Choice({ name, selected, onClick, children }: { name: string; selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <label className={cn(
      "relative flex min-h-20 cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left text-lg transition-colors focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary-dark",
      selected ? "border-primary bg-accent-wash" : "border-line bg-surface hover:border-primary",
    )}>
      <input type="radio" name={name} checked={selected} onChange={onClick} className="sr-only" />
      <span className="min-w-0 flex-1">{children}</span>
      {selected ? <CheckCircle2 className="shrink-0 text-primary" aria-hidden /> : <Circle className="shrink-0 text-muted" aria-hidden />}
    </label>
  );
}
