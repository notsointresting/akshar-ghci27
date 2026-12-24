"use client";

import { useState } from "react";
import { BiLabel } from "@/components/bi";
import { Loading, StoryMissing } from "@/components/not-found-story";
import { BookOpen, User } from "lucide-react";
import { Btn, Card, LinkBtn, PageHead, Screen, SectionHead } from "@/components/ui";
import { useStory } from "@/components/use-story";
import { T } from "@/lib/i18n";
import { CHILDREN, getGroup } from "@/lib/sample/data";
import { childCodes } from "@/lib/screens/group";
import { AnswerGrid } from "./answer-grid";

/** Screen D. Adult marks one child at a time. */
export function QuestionsScreen({ id }: { id: string }) {
  const story = useStory(id);
  const [selected, setSelected] = useState<string>();

  if (story === undefined) return <Loading />;
  if (story === null) return <StoryMissing />;

  const codes = childCodes(story.groupId, CHILDREN);
  const child = selected && codes.includes(selected) ? selected : codes[0];

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.questions.te} en="Comprehension questions" back="/" />

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-latin text-xs font-medium text-muted">{getGroup(story.groupId).en}</span>
          {child && (
            <span className="rounded-lg bg-warm px-2.5 py-1 font-latin text-xs font-medium text-warm-ink">
              {T.child.en}: {child}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 border-t border-line/60 pt-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
            <BookOpen size={22} aria-hidden />
          </span>
          <p lang="te" className="text-xl font-semibold">
            {story.title}
          </p>
        </div>
      </Card>

      {!story.approved ? (
        <LinkBtn href={`/review/${id}`}><BiLabel label={T.review} /></LinkBtn>
      ) : (
        <>
          <SectionHead te={T.selectChild.te} en={T.selectChild.en} />
          <div role="group" aria-label={T.selectChild.en} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {codes.map((code) => (
              <Btn key={code} aria-pressed={child === code} className="font-latin min-h-14"
                variant={child === code ? "primary" : "secondary"} onClick={() => setSelected(code)}>
                <User size={18} aria-hidden />{code}
              </Btn>
            ))}
          </div>
          {child && <AnswerGrid key={child} story={story} codes={[child]} />}
        </>
      )}

      <LinkBtn href="/" variant="secondary">
        <BiLabel label={T.today} />
      </LinkBtn>
    </Screen>
  );
}
