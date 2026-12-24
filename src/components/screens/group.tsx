"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Circle, Layers, PlusCircle, User } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Loading } from "@/components/not-found-story";
import { Btn, Card, LetterTile, LinkBtn, PageHead, Screen, SectionHead } from "@/components/ui";
import { T } from "@/lib/i18n";
import { listApproved, loadDemoStories, type SavedStory } from "@/lib/offline/store";
import { CHILDREN, SAMPLE_STORIES, type Group } from "@/lib/sample/data";
import { childCodes, groupStories, learnedLetters } from "@/lib/screens/group";
import { AnswerGrid } from "./answer-grid";

export function GroupScreen({ group }: { group: Group }) {
  const [approved, setApproved] = useState<SavedStory[] | null>();
  const [selectedId, setSelectedId] = useState<string>();
  const codes = childCodes(group.id, CHILDREN);
  const { stories, selected } = groupStories(group.id, approved ?? [], SAMPLE_STORIES, selectedId);

  useEffect(() => {
    let live = true;
    listApproved().then(
      (rows) => live && setApproved(rows),
      () => live && setApproved(null),
    );
    return () => {
      live = false;
    };
  }, []);

  async function loadDemo() {
    try {
      await loadDemoStories();
      setApproved(await listApproved());
    } catch {
      setApproved(null);
    }
  }

  const letters = learnedLetters(group);

  return (
    <Screen className="max-w-4xl">
      <PageHead te={group.te} en={`${group.en} · Reading group`} back="/" />

      <Card className="flex items-center gap-4 bg-accent-wash">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-chip text-primary">
          <BookOpen size={24} aria-hidden />
        </span>
        <div className="flex-1">
          <BiLabel label={group} className="text-lg" />
          <p className="font-latin text-xs text-muted">
            {letters.length} letters learned · {codes.length} children
          </p>
        </div>
      </Card>

      <section className="flex flex-col gap-2">
        <SectionHead te={T.learnedLetters.te} en={T.learnedLetters.en} />
        <div className="flex flex-wrap gap-2">
          {letters.map((l) => (
            <LetterTile key={l}>{l}</LetterTile>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <SectionHead te={T.children.te} en={`${group.en} roster`} />
        <ul className="grid grid-cols-3 gap-2">
          {codes.map((code) => (
            <li key={code}>
              <Card className="flex items-center justify-center gap-2 p-3">
                <User size={18} aria-hidden className="text-primary" />
                <span className="font-latin font-semibold">{code}</span>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <SectionHead te={T.yourStories.te} en={T.yourStories.en} />
      <div className="flex flex-wrap items-center gap-2">
        {stories.map((story) => (
          <Btn
            key={story.id}
            variant="secondary"
            aria-pressed={story.id === selected.id}
            className="aria-pressed:border-primary aria-pressed:bg-chip"
            onClick={() => setSelectedId(story.id)}
          >
            {story.id === selected.id ? <Check size={20} aria-hidden /> : <Circle size={20} aria-hidden />}
            <span lang="te" className="font-semibold">
              {story.title}
            </span>
          </Btn>
        ))}
      </div>
      {approved === undefined && <Loading />}
      {approved === null && (
        <p role="alert">
          <BiLabel label={T.marksUnavailable} />
        </p>
      )}
      {approved && !selected && (
        <Card className="flex flex-col items-start gap-3">
          <BiLabel label={T.noStories} />
          {approved.length === 0 && (
            <Btn variant="secondary" onClick={loadDemo}>
              <BiLabel label={T.loadDemo} />
            </Btn>
          )}
        </Card>
      )}
      {selected && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <LinkBtn href={`/read/${selected.id}`}>
              <BookOpen size={20} aria-hidden />
              <BiLabel label={T.read} />
            </LinkBtn>
            <LinkBtn href={`/warmup/${selected.id}`} variant="secondary">
              <Layers size={20} aria-hidden />
              <BiLabel label={T.warmUp} />
            </LinkBtn>
          </div>
          <AnswerGrid key={selected.id} story={selected} codes={codes} />
          <LinkBtn href={`/questions/${selected.id}`} variant="secondary">
            <BiLabel label={T.questions} align="center" />
          </LinkBtn>
        </>
      )}
      <LinkBtn href="/make" className="min-h-14 w-full">
        <PlusCircle size={22} aria-hidden />
        <BiLabel label={T.make} />
      </LinkBtn>
    </Screen>
  );
}
