import { partsOf, wordsOf } from "../engine";
import { CHILDREN, getGroup, learnedKeys, type DraftStory } from "../sample/data";

export type ReadingMark = "right" | "notyet";

export interface ReadingProfile {
  childCode: string;
  groupId: string;
  storyId: string;
  checkedAt: number;
  marks: ReadingMark[];
  practiceParts: string[];
}

export const checkWords = (sentences: string[]) => sentences.flatMap(wordsOf);

export function checkTotals(marks: ReadingMark[]) {
  const right = marks.filter((m) => m === "right").length;
  return { right, notyet: marks.length - right };
}

export function partLabel(key: string) {
  const letter = key.slice(2);
  if (key.startsWith("H:")) return `◌్${letter}`;
  if (key.startsWith("S:") || key.startsWith("M:")) return `◌${letter}`;
  return letter;
}

/** A missed word suggests possible practice letters. The teacher can exclude any of them. */
export function readingProfile(
  story: Pick<DraftStory, "id" | "sentences" | "groupId">,
  childCode: string,
  marks: ReadingMark[],
  checkedAt: number,
  excluded: string[] = [],
): ReadingProfile | undefined {
  const words = checkWords(story.sentences);
  if (!words.length || marks.length !== words.length ||
      !words.every((_, i) => marks[i] === "right" || marks[i] === "notyet")) return;
  if (!CHILDREN.some((c) => c.groupId === story.groupId && c.code === childCode)) return;
  const learned = learnedKeys(getGroup(story.groupId));
  const missed = words.flatMap((word, i) => marks[i] === "notyet" ? partsOf(word).parts : []);
  const practiceParts = [...new Set(missed)].filter((p) => learned.has(p) && !excluded.includes(p));
  return { childCode, groupId: story.groupId, storyId: story.id, checkedAt, marks, practiceParts };
}

/** Profiles arrive newest first. A new all-right check supersedes any earlier difficulty. */
export function practiceFor(profiles: ReadingProfile[], groupId: string, code?: string) {
  return profiles.find((p) => p.groupId === groupId && (code === undefined || p.childCode === code));
}
