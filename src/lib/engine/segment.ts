import type { Akshara, PartKey } from "./types";
import {
  VIRAMA,
  isConsonant,
  isIndepVowel,
  isJoiner,
  isModifier,
  isPunct,
  isVowelSign,
} from "./unicode";

export interface Segmentation {
  aksharas: Akshara[];
  /** Flat part keys in reading order (what the child must know). */
  parts: PartKey[];
  /** Characters the engine does not recognise (Latin, digits, stray signs, a lone virama). */
  unknown: string[];
}

/** Telugu text is compared in NFC so ై is always one code point, whatever the keyboard typed. */
export const normalize = (s: string) => s.normalize("NFC");

/**
 * Split one word into aksharas. Handles consonant + vowel sign, conjuncts (virama + consonant,
 * any depth, e.g. స్త్ర), independent vowels, sunna / visarga / chandrabindu, and ZWJ/ZWNJ.
 * Punctuation is skipped. Anything else (Latin, digits, a vowel sign with no letter before it,
 * a virama with nothing after it) lands in `unknown` and makes the word fail.
 */
export function segment(word: string): Segmentation {
  const chars = Array.from(normalize(word)).filter((ch) => !isJoiner(ch.codePointAt(0)!));
  const aksharas: Akshara[] = [];
  const unknown: string[] = [];
  let i = 0;

  const readModifiers = (parts: PartKey[], text: { s: string }) => {
    while (i < chars.length && isModifier(chars[i].codePointAt(0)!)) {
      parts.push(`M:${chars[i]}`);
      text.s += chars[i];
      i++;
    }
  };

  while (i < chars.length) {
    const ch = chars[i];
    const c = ch.codePointAt(0)!;
    if (isPunct(ch)) {
      i++;
    } else if (isIndepVowel(c)) {
      const parts: PartKey[] = [`V:${ch}`];
      const text = { s: ch };
      i++;
      readModifiers(parts, text);
      aksharas.push({ text: text.s, parts, complex: false });
    } else if (isConsonant(c)) {
      const parts: PartKey[] = [`C:${ch}`];
      const text = { s: ch };
      let complex = false;
      i++;
      // Conjunct chain: virama + consonant, repeated.
      while (
        i + 1 < chars.length &&
        chars[i].codePointAt(0) === VIRAMA &&
        isConsonant(chars[i + 1].codePointAt(0)!)
      ) {
        parts.push(`H:${chars[i + 1]}`);
        text.s += chars[i] + chars[i + 1];
        complex = true;
        i += 2;
      }
      if (i < chars.length && chars[i].codePointAt(0) === VIRAMA) {
        // Dangling virama (word-final or before a non-consonant): not decodable.
        unknown.push(chars[i]);
        text.s += chars[i];
        i++;
      }
      // Vowel sign, plus an optional length mark that did not compose (ె + ౖ is rare after NFC).
      while (i < chars.length && isVowelSign(chars[i].codePointAt(0)!)) {
        parts.push(`S:${chars[i]}`);
        text.s += chars[i];
        i++;
      }
      readModifiers(parts, text);
      aksharas.push({ text: text.s, parts, complex });
    } else {
      // Stray vowel sign, modifier, virama, digit, Latin letter, symbol.
      unknown.push(ch);
      i++;
    }
  }
  return { aksharas, parts: aksharas.flatMap((a) => a.parts), unknown };
}

/** Break a word into the parts a child must know to decode it. */
export function partsOf(word: string): { parts: PartKey[]; unknown: string[] } {
  const { parts, unknown } = segment(word);
  return { parts, unknown };
}

export interface Token {
  text: string;
  start: number;
  end: number;
  /** A run of non-space, non-punctuation characters. */
  isWord: boolean;
}

/** Split a sentence into words and gaps, keeping positions so a UI can highlight in place. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const chars = Array.from(text);
  let pos = 0;
  let cur: { start: number; s: string; word: boolean } | null = null;
  const flush = (end: number) => {
    if (cur) tokens.push({ text: cur.s, start: cur.start, end, isWord: cur.word });
    cur = null;
  };
  for (const ch of chars) {
    // Joiners are not punctuation, so they stay inside a word.
    const isWordChar = !isPunct(ch);
    if (cur && cur.word === isWordChar) cur.s += ch;
    else {
      flush(pos);
      cur = { start: pos, s: ch, word: isWordChar };
    }
    pos += ch.length;
  }
  flush(pos);
  return tokens;
}

/** Just the words of a text. */
export function wordsOf(text: string): string[] {
  return tokenize(text)
    .filter((t) => t.isWord)
    .map((t) => normalize(t.text));
}
