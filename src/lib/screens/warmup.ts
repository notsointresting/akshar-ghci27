import { heartWordsOf, seedWordBank, segment, wordsOf } from "../engine";

const hearts = new Set(heartWordsOf(seedWordBank));

/** Longest in aksharas first. Ties retain the story's reading order. */
export function warmupWords(sentences: readonly string[]): string[] {
  const unique = new Set(sentences.flatMap(wordsOf));
  return [...unique]
    .filter((word) => !hearts.has(word))
    .map((word) => ({ word, ...segment(word) }))
    .filter(({ aksharas, unknown }) => aksharas.length > 0 && unknown.length === 0)
    .sort((a, b) => b.aksharas.length - a.aksharas.length)
    .slice(0, 8)
    .map(({ word }) => word);
}

/** Exploration counts unique eligible words, not correctness or an assessment. */
export function warmupProgress(words: readonly string[], viewed: readonly string[]) {
  const eligible = new Set(words);
  return { total: eligible.size, viewed: new Set(viewed.filter((word) => eligible.has(word))).size };
}
