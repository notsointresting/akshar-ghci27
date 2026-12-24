import { checkWord, failingWords } from "./check";
import { normalize, segment, tokenize } from "./segment";
import type { PartKey, StoryCheck, WordBankEntry } from "./types";

/** Plain-language name of a part, for a model prompt or a teacher tooltip. */
export function describePart(key: PartKey): string {
  const [kind, ch] = [key[0], key.slice(2)];
  switch (kind) {
    case "C":
      return `the letter ${ch}`;
    case "V":
      return `the vowel ${ch}`;
    case "S":
      return `the vowel sign ${ch}`;
    case "H":
      return `the conjunct (vattu) ్${ch}`;
    case "M":
      return `the mark ${ch}`;
    default:
      return key;
  }
}

/** Repair notes for the next model round: one line per failing word, naming the missing part. */
export function repairNotes(check: StoryCheck): string {
  const lines = failingWords(check).map((w) => {
    const bits = [
      ...w.missing.map((m) => `${describePart(m)} is not learned`),
      ...w.unknown.map((u) => `${JSON.stringify(u)} is not allowed`),
    ];
    return `"${w.word}": ${bits.join("; ")}`;
  });
  if (check.heartCapExceeded) lines.push("too many approved whole words; use fewer of them");
  return lines.join("\n");
}

/** Number of aksharas in a word (0 for non-Telugu). */
const akshaCount = (w: string) => segment(w).aksharas.length;

function editDistance(a: string[], b: string[]): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return dp[a.length][b.length];
}

/** Word-bank words the child can read now, closest in shape to the failing word first. */
export function suggestReplacements(
  word: string,
  bank: readonly WordBankEntry[],
  learned: ReadonlySet<PartKey>,
  limit = 5,
): WordBankEntry[] {
  const target = segment(word).aksharas.map((a) => a.text);
  return bank
    .filter((e) => normalize(e.text) !== normalize(word) && checkWord(e.text, learned).ok)
    .map((e) => {
      const cand = segment(e.text).aksharas.map((a) => a.text);
      return { e, d: editDistance(target, cand), len: Math.abs(akshaCount(e.text) - target.length) };
    })
    .sort((x, y) => x.d - y.d || x.len - y.len)
    .slice(0, limit)
    .map((x) => x.e);
}

export interface BankRepair {
  sentences: string[];
  replaced: { from: string; to: string }[];
  /** Words nothing in the bank could replace. */
  unresolved: string[];
}

/**
 * Last-resort repair after the model rounds: swap each failing word for the closest decodable
 * word-bank word. Punctuation and spacing are kept. The teacher still reviews the result.
 */
export function repairWithWordBank(
  sentences: string[],
  learned: ReadonlySet<PartKey>,
  bank: readonly WordBankEntry[],
  check: StoryCheck,
): BankRepair {
  const choice = new Map<string, string>();
  const unresolved: string[] = [];
  for (const w of failingWords(check)) {
    const best = suggestReplacements(w.word, bank, learned, 1)[0];
    if (best) choice.set(normalize(w.word), best.text);
    else unresolved.push(w.word);
  }
  const replaced: { from: string; to: string }[] = [];
  const out = sentences.map((s) =>
    tokenize(s)
      .map((t) => {
        const to = t.isWord ? choice.get(normalize(t.text)) : undefined;
        if (to) {
          replaced.push({ from: t.text, to });
          return to;
        }
        return t.text;
      })
      .join(""),
  );
  return { sentences: out, replaced, unresolved };
}
