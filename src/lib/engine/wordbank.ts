import { checkWord } from "./check";
import { normalize, segment } from "./segment";
import type { PartKey, WordBank, WordBankEntry } from "./types";

/** Problems with a word-bank file; empty means usable. */
export function validateWordBank(bank: WordBank): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  if (bank.version !== 1) errors.push(`unknown version ${bank.version}`);
  if (!bank.licence?.trim()) errors.push("licence is required");
  if (!bank.source?.trim()) errors.push("source is required");
  for (const e of bank.words) {
    const t = normalize(e.text);
    if (t !== e.text) errors.push(`${e.text}: not in NFC form`);
    const seg = segment(t);
    if (!seg.parts.length) errors.push(`${e.text}: no Telugu letters`);
    if (seg.unknown.length) errors.push(`${e.text}: unknown characters ${JSON.stringify(seg.unknown)}`);
    if (/\s/.test(t)) errors.push(`${e.text}: contains whitespace`);
    if (seen.has(t)) errors.push(`${e.text}: duplicate`);
    seen.add(t);
  }
  return errors;
}

/** Entries the child can read with the learned set. Heart words always pass when asked. */
export function decodableWords(
  bank: WordBank | readonly WordBankEntry[],
  learned: ReadonlySet<PartKey>,
  opts: { includeHeart?: boolean } = {},
): WordBankEntry[] {
  const words = Array.isArray(bank) ? bank : (bank as WordBank).words;
  return words.filter((e) => (opts.includeHeart && e.heart) || checkWord(e.text, learned).ok);
}

/** Words that use a given part, useful for "new letter plus 5 or 6 story words". */
export function wordsPractising(
  entries: readonly WordBankEntry[],
  part: PartKey,
): WordBankEntry[] {
  return entries.filter((e) => segment(e.text).parts.includes(part));
}

export const heartWordsOf = (bank: WordBank): string[] =>
  bank.words.filter((e) => e.heart).map((e) => normalize(e.text));
