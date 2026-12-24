/**
 * Hand-written stories with one storyline each. In tests the AI writer rarely joined decodable
 * sentences into a story, so one of these is the backup when the AI fails and the group can read every word.
 * Written by Claude, not yet reviewed by a Telugu speaker. CHECK(telugu)
 */
import stories from "../../../data/stories/ready-made.json";
import { partsOf } from "../engine";
import { wordsOf } from "../engine/segment";
import type { PartKey } from "../engine/types";
import type { Checker, LoopResult, StoryRequest } from "./types";

const CHOICES = 4;

export function readyMadeStory(req: StoryRequest, checker: Checker, random = Math.random): LoopResult | undefined {
  const learned: ReadonlySet<PartKey> = new Set(req.learnedParts);
  const lines = (s: (typeof stories)[number]) => [s.title, ...s.sentences, ...s.questions];
  const fits = stories.filter((s) => checker.checkStory(lines(s), learned).readable);
  const practice = new Set(req.practiceParts ?? []);
  // Words that use a letter the group is practising. A matching theme breaks ties.
  const score = (s: (typeof stories)[number]) =>
    s.sentences.flatMap(wordsOf).filter((w) => partsOf(w).parts.some((p) => practice.has(p))).length * 10 +
    Number(req.theme === s.theme);
  // Any of the few best, so that pressing Make again can give another story.
  const pool = [...fits].sort((a, b) => score(b) - score(a)).slice(0, CHOICES);
  const found = pool[Math.floor(random() * pool.length)];
  if (!found) return undefined;
  const { title, sentences, questions } = found;
  return {
    story: { title, sentences, questions },
    check: checker.checkStory([title, ...sentences], learned),
    questionsCheck: checker.checkStory(questions, learned),
    readable: true,
    tooManySwaps: false,
    rounds: 0,
    usedWordBankFill: false,
    swapped: [],
    history: [],
    provider: "ready-made",
  };
}
