import type { PartKey } from "../engine/types";
import type { Checker, Story } from "./types";

export interface FillResult {
  story: Story;
  swapped: { from: string; to: string }[];
}

/**
 * Last resort after the model rounds fail: replace every unreadable word with a
 * word-bank word that passes. Prefers a bank word of similar length, rotates through
 * candidates so the story does not repeat one word. Marks swaps for the teacher.
 * Throws if the bank has no readable word at all.
 */
export function fillFromWordBank(
  story: Story,
  wordBank: string[],
  learned: ReadonlySet<PartKey>,
  checker: Checker,
  keep: ReadonlySet<string> = new Set(),
): FillResult {
  const good = [...new Set(wordBank)].filter((w) => checker.checkWord(w, learned).ok);
  if (!good.length) throw new Error("Word bank has no readable word for this group");
  const swapped: { from: string; to: string }[] = [];
  let rot = 0;
  const fixText = (text: string) =>
    text
      .split(/(\s+)/)
      .map((tok) => {
        // Punctuation stays on the token, so check the bare word and put the punctuation back.
        const [, lead, bare, tail] = /^([^\p{L}\p{M}\p{N}\p{S}]*)(.*?)([^\p{L}\p{M}\p{N}\p{S}]*)$/u.exec(tok)!;
        if (!bare || keep.has(bare) || keep.has(tok) || checker.checkWord(bare, learned).ok) return tok;
        const len = (w: string) => Math.abs(Array.from(w).length - Array.from(bare).length);
        const byLen = [...good].sort((a, b) => len(a) - len(b));
        const near = byLen.filter((w) => len(w) === len(byLen[0]));
        const pick = near[rot++ % near.length];
        swapped.push({ from: bare, to: pick });
        return lead + pick + tail;
      })
      .join("");
  return {
    story: {
      title: fixText(story.title),
      sentences: story.sentences.map(fixText),
      questions: story.questions.map(fixText),
    },
    swapped,
  };
}
