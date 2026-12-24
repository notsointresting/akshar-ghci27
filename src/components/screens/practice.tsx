"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading } from "@/components/not-found-story";
import { Say } from "@/components/say";
import { TracePad } from "@/components/trace-pad";
import { Art, ART, Btn, Card, Chip, LinkBtn, Screen, SectionHead } from "@/components/ui";
import { T } from "@/lib/i18n";
import { latestProfiles, loadStory } from "@/lib/offline/store";
import { getGroup } from "@/lib/sample/data";
import { partLabel } from "@/lib/screens/assessment";
import { missedWords, practiceLetters, type PracticeLetter } from "@/lib/screens/practice";

interface Session {
  letters: PracticeLetter[];
  missed: string[];
}

async function load(code: string): Promise<Session | null> {
  const profile = (await latestProfiles()).find((p) => p.childCode === code);
  if (!profile?.practiceParts.length) return null;
  const story = await loadStory(profile.storyId);
  return {
    letters: practiceLetters(profile.practiceParts, getGroup(profile.groupId)),
    missed: story ? missedWords(story.sentences, profile) : [],
  };
}

/** One letter at a time: hear it, trace it, join it, read it. Then the missed words again. */
export function PracticeScreen({ code }: { code: string }) {
  const [session, setSession] = useState<Session | null>();
  const [step, setStep] = useState(0);

  useEffect(() => {
    let live = true;
    load(code).then((s) => live && setSession(s), () => live && setSession(null));
    return () => { live = false; };
  }, [code]);

  if (session === undefined) return <Loading />;
  const letters = session?.letters ?? [];
  const letter = letters[step];

  function go(next: number) {
    setStep(next);
    window.scrollTo(0, 0);
  }

  return (
    <Screen className="max-w-2xl pb-10">
      <header className="flex items-center justify-between gap-3">
        <LinkBtn href="/" variant="secondary" className="px-3" aria-label={T.close.en}>
          <ArrowLeft size={22} aria-hidden /><BiLabel label={T.close} />
        </LinkBtn>
        <h1 className="sr-only">{T.practiceLetters.en}</h1>
        <Chip className="text-base">{code}</Chip>
      </header>

      {!letters.length ? (
        <Card className="flex flex-col items-center gap-4 text-center">
          <Art src={ART.book} className="size-32 rounded-2xl" />
          <p><BiLabel label={T.noPractice} align="center" /></p>
        </Card>
      ) : (
        <>
          <ol aria-label={T.practiceLetters.en} className="flex justify-center gap-2">
            {letters.map((l, i) => (
              <li key={l.part}>
                <button type="button" lang="te" aria-current={i === step ? "step" : undefined} onClick={() => go(i)}
                  className={`flex size-14 items-center justify-center rounded-full border-2 text-2xl font-semibold ${i === step ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted"}`}>
                  {partLabel(l.part)}
                </button>
              </li>
            ))}
          </ol>

          {letter ? (
            <div key={letter.part} className="lesson-enter flex flex-col gap-6">
              <Card className="flex flex-col items-center gap-4 bg-warm">
                <Say text={letter.show} className="max-w-xs py-4">
                  <span lang="te" className="text-7xl font-bold text-primary-dark">{letter.show}</span>
                </Say>
              </Card>

              <section className="flex flex-col gap-3">
                <SectionHead te={T.trace.te} en={T.trace.en} />
                <TracePad text={letter.show} />
              </section>

              {letter.builds.length > 0 && (
                <section className="flex flex-col gap-3">
                  <SectionHead te={T.blend.te} en={T.blend.en} />
                  <ul className="grid grid-cols-2 gap-3">
                    {letter.builds.map((b) => (
                      <li key={b.text}>
                        <Say text={b.text} className="flex-wrap">
                          <span lang="te" className="text-xl text-muted">{b.pieces.map((p) => (/^\p{M}/u.test(p) ? "◌" + p : p)).join(" + ")} =</span>
                          <span lang="te" className="text-3xl font-bold text-primary-dark">{b.text}</span>
                        </Say>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {letter.words.length > 0 && (
                <section className="flex flex-col gap-3">
                  <SectionHead te={T.readWords.te} en={T.readWords.en} />
                  <ul className="grid grid-cols-2 gap-3">
                    {letter.words.map((w) => <li key={w}><Say text={w} /></li>)}
                  </ul>
                </section>
              )}
            </div>
          ) : (
            <div className="lesson-enter flex flex-col gap-6">
              <Card className="flex flex-col items-center gap-3 bg-accent-wash text-center">
                <Art src={ART.mascot} className="size-40 rounded-2xl" />
                <p className="text-3xl"><BiLabel label={T.wellDone} align="center" /></p>
              </Card>
              {session!.missed.length > 0 && (
                <section className="flex flex-col gap-3">
                  <SectionHead te={T.tryAgain.te} en={T.tryAgain.en} />
                  <ul className="grid grid-cols-2 gap-3">
                    {session!.missed.map((w) => (
                      <li key={w} lang="te" className="rounded-2xl border border-line bg-surface p-4 text-center text-3xl font-semibold wrap-anywhere">{w}</li>
                    ))}
                  </ul>
                </section>
              )}
              <LinkBtn href="/make" className="min-h-14"><BiLabel label={T.make} /></LinkBtn>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Btn variant="secondary" className="min-h-20 text-xl" disabled={step === 0} onClick={() => go(step - 1)}>
              <ArrowLeft size={26} aria-hidden /><BiLabel label={T.back} align="center" />
            </Btn>
            <Btn className="min-h-20 text-xl" disabled={step >= letters.length} onClick={() => go(step + 1)}>
              <BiLabel label={T.next} align="center" /><ArrowRight size={26} aria-hidden />
            </Btn>
          </div>
        </>
      )}
    </Screen>
  );
}
