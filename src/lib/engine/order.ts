import { segment } from "./segment";
import { checkWord } from "./check";
import type { AksharaOrder, PartKey, PartKind } from "./types";
import {
  isConsonant,
  isIndepVowel,
  isModifier,
  isVowelSign,
} from "./unicode";

const KINDS: PartKind[] = ["C", "V", "S", "H", "M"];

/** True for a well-formed key such as "C:క" whose letter belongs to that kind. */
export function isValidPartKey(key: string): boolean {
  const chars = Array.from(key);
  if (chars.length !== 3 || chars[1] !== ":" || !KINDS.includes(chars[0] as PartKind)) return false;
  const c = chars[2].codePointAt(0)!;
  switch (chars[0] as PartKind) {
    case "C":
    case "H":
      return isConsonant(c);
    case "V":
      return isIndepVowel(c);
    case "S":
      return isVowelSign(c);
    case "M":
      return isModifier(c);
  }
}

/** Problems with an order file; empty array means it is usable. */
export function validateOrder(order: AksharaOrder): string[] {
  const errors: string[] = [];
  const seen = new Map<PartKey, number>();
  if (!order.steps.length) errors.push("order has no steps");
  order.steps.forEach((s, idx) => {
    if (s.step !== idx + 1) errors.push(`step numbers must run 1..n, got ${s.step} at position ${idx + 1}`);
    if (!s.parts.length) errors.push(`step ${s.step} is empty`);
    for (const p of s.parts) {
      if (!isValidPartKey(p)) errors.push(`step ${s.step}: bad part key ${JSON.stringify(p)}`);
      else if (seen.has(p)) errors.push(`step ${s.step}: ${p} already taught at step ${seen.get(p)}`);
      else seen.set(p, s.step);
    }
  });
  return errors;
}

/** Everything a child knows once step `step` (1-based) is done. Step 0 is nothing. */
export function learnedAtStep(order: AksharaOrder, step: number): Set<PartKey> {
  const out = new Set<PartKey>();
  for (const s of order.steps) if (s.step <= step) s.parts.forEach((p) => out.add(p));
  return out;
}

/** The step at which a part is first taught, or null if the order never teaches it. */
export function stepOfPart(order: AksharaOrder, part: PartKey): number | null {
  return order.steps.find((s) => s.parts.includes(part))?.step ?? null;
}

/** First step at which the word is fully decodable, or null if the order never gets there. */
export function stepOfWord(order: AksharaOrder, word: string): number | null {
  const { parts, unknown } = segment(word);
  if (unknown.length || !parts.length) return null;
  let max = 0;
  for (const p of parts) {
    const s = stepOfPart(order, p);
    if (s === null) return null;
    max = Math.max(max, s);
  }
  return max;
}

/** Check a word list against one step of an order. */
export function checkWordList(words: string[], order: AksharaOrder, step: number) {
  const learned = learnedAtStep(order, step);
  return words.map((w) => checkWord(w, learned));
}

/** What a child must still learn to read a word, given a learned set. */
export function missingForWord(word: string, learned: ReadonlySet<PartKey>): PartKey[] {
  return checkWord(word, learned).missing;
}
