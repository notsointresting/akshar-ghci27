import { normalize, segment, wordsOf } from "./segment";
import type { PartKey, StoryCheck, StoryMeasures, WordCheck } from "./types";

export interface CheckOptions {
  /** Whole words the teacher has approved (e.g. ఉంది). They pass even if a part is unlearned. */
  heartWords?: ReadonlySet<string>;
  /** Cap on heart words used, as a share of all words. Default 0.1. */
  maxHeartShare?: number;
}

export const DEFAULT_MAX_HEART_SHARE = 0.1;

/** Build a heart-word set with the same normalisation the checker uses. */
export const heartSet = (words: Iterable<string>): Set<string> =>
  new Set([...words].map((w) => normalize(w.trim())));

export function checkWord(
  word: string,
  learned: ReadonlySet<PartKey>,
  opts: Pick<CheckOptions, "heartWords"> = {},
): WordCheck {
  const { parts, unknown } = segment(word);
  const missing = [...new Set(parts.filter((p) => !learned.has(p)))];
  const decodable = missing.length === 0 && unknown.length === 0;
  const isHeart =
    !decodable && unknown.length === 0 && !!opts.heartWords?.has(normalize(word));
  return { word, ok: decodable || isHeart, missing, unknown, ...(isHeart ? { heart: true } : {}) };
}

/** Check a list of sentences. Punctuation splits words; heart words are capped. */
export function checkStory(
  sentences: string[],
  learned: ReadonlySet<PartKey>,
  opts: CheckOptions = {},
): StoryCheck {
  const words = sentences
    .flatMap((s) => wordsOf(s))
    .filter((w) => {
      const seg = segment(w);
      return seg.parts.length > 0 || seg.unknown.length > 0;
    })
    .map((w) => checkWord(w, learned, opts));
  const passed = words.filter((w) => w.ok).length;
  const heartWords = words.filter((w) => w.heart).map((w) => w.word);
  const heartShare = words.length ? heartWords.length / words.length : 0;
  const cap = opts.maxHeartShare ?? DEFAULT_MAX_HEART_SHARE;
  const heartCapExceeded = heartShare > cap + 1e-9;
  return {
    readable: words.length > 0 && passed === words.length && !heartCapExceeded,
    score: words.length ? passed / words.length : 0,
    words,
    heartWords,
    heartShare,
    heartCapExceeded,
  };
}

/** The words that failed, once each, for the repair step. */
export function failingWords(check: StoryCheck): WordCheck[] {
  const seen = new Set<string>();
  return check.words.filter((w) => {
    if (w.ok || seen.has(w.word)) return false;
    seen.add(w.word);
    return true;
  });
}

/** Story card numbers: aksharas per sentence, share of complex aksharas, parts practised. */
export function storyMeasures(sentences: string[]): StoryMeasures {
  const clean = sentences.filter((s) => s.trim().length > 0);
  const words = clean.flatMap((s) => wordsOf(s));
  const aksharas = words.flatMap((w) => segment(w).aksharas);
  const complexAksharas = aksharas.filter((a) => a.complex).length;
  return {
    sentences: clean.length,
    words: words.length,
    aksharas: aksharas.length,
    aksharasPerSentence: clean.length ? aksharas.length / clean.length : 0,
    complexAksharas,
    complexShare: aksharas.length ? complexAksharas / aksharas.length : 0,
    partsUsed: [...new Set(aksharas.flatMap((a) => a.parts))],
  };
}
