import { segment } from "../engine";
import { partLabel } from "./assessment";
import type { LastRead } from "../offline/db";
import { CHILDREN, type DraftStory } from "../sample/data";

/** Keep each written Telugu syllable intact above its separate base letters and signs. */
export function wordLetters(word: string) {
  const { aksharas, unknown } = segment(word);
  if (unknown.length) return [];
  return aksharas.map(({ text, parts }) => ({ text, letters: parts.map(partLabel) }));
}

export const playbackRate = (slow: boolean) => slow ? 0.75 : 1;

/** Skip blank lines and keep the current sentence within the available story. */
export function readingPage(sentences: readonly string[], index: number) {
  const lines = sentences.filter((sentence) => sentence.trim());
  if (!lines.length) return null;

  const current = Math.max(0, Math.min(index, lines.length - 1));
  return {
    sentence: lines[current],
    previous: current > 0 ? current - 1 : null,
    next: current + 1 < lines.length ? current + 1 : null,
  };
}

/** Opening or previewing a story never counts as an individual read. */
export function completedRead(
  story: Pick<DraftStory, "id" | "groupId" | "sentences"> & { approved: boolean },
  code: string,
  index: number,
): LastRead | undefined {
  if (!story.approved || readingPage(story.sentences, index)?.next !== null) return;
  if (!CHILDREN.some((c) => c.groupId === story.groupId && c.code === code)) return;
  return { childCode: code, storyId: story.id };
}
