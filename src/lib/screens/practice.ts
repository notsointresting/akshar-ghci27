import { checkWord, normalize, segment, wordsPractising, type PartKey, type WordBankEntry } from "../engine";
import { seedWordBank } from "../engine/presets";
import { GROUPS, learnedKeys, type Group } from "../sample/data";
import { checkWords, type ReadingProfile } from "./assessment";

/** Short practice between a reading check and the next story: only what this child missed. */
export const MAX_LETTERS = 4;

export interface PracticeLetter {
  part: PartKey;
  /** The written akshara the child hears and traces. */
  show: string;
  /** Syllables made with this part, using only what the group has learned. */
  builds: { text: string; pieces: string[] }[];
  /** Word-bank words that contain the part and are fully readable by this group. */
  words: string[];
}

const VIRAMA = "\u0C4D";

function syllables(part: PartKey, g: Group): PracticeLetter["builds"] {
  const [kind, ch] = [part[0], part.slice(2)];
  const signs = Array.from(g.signs);
  const consonants = Array.from(g.consonants);
  const make = (...pieces: string[]) => ({ text: normalize(pieces.join("")), pieces });
  if (kind === "C") return signs.slice(0, 4).map((s) => make(ch, s));
  if (kind === "S" || kind === "M") return consonants.slice(0, 4).map((c) => make(c, ch));
  // A doubled consonant (చ్చ, మ్మ) is the vattu shape children meet most.
  if (kind === "H") return ["", ...signs.slice(0, 3)].map((s) => ({ text: normalize(ch + VIRAMA + ch + s), pieces: [ch + VIRAMA, ch, s].filter(Boolean) }));
  return [];
}

function wordsFor(part: PartKey, learned: ReadonlySet<PartKey>, bank: readonly WordBankEntry[]) {
  return wordsPractising(bank, part)
    .filter((e) => checkWord(e.text, learned).ok)
    .sort((a, b) => Number(b.reviewed ?? false) - Number(a.reviewed ?? false))
    .slice(0, 4)
    .map((e) => e.text);
}

export function practiceLetters(
  parts: readonly PartKey[],
  group: Group,
  bank: readonly WordBankEntry[] = seedWordBank.words,
): PracticeLetter[] {
  const learned = learnedKeys(group);
  return parts.filter((p) => learned.has(p)).slice(0, MAX_LETTERS).map((part) => {
    const ch = part.slice(2);
    const builds = syllables(part, group);
    // A sign, sunna or vattu cannot be written alone, so it is shown on its first syllable.
    const show = part.startsWith("C:") || part.startsWith("V:") ? ch : builds[0]?.text ?? ch;
    return { part, show, builds, words: wordsFor(part, learned, bank) };
  });
}

/** The words this child could not read, once each, to try again after practising. */
export function missedWords(sentences: string[], profile: Pick<ReadingProfile, "marks">) {
  return [...new Set(checkWords(sentences).filter((_, i) => profile.marks[i] === "notyet"))];
}

/** Read-aloud accepts only one syllable a demo group has learned, or a word-bank word. */
export function sayable(text: string, bank: readonly WordBankEntry[] = seedWordBank.words) {
  if (text !== normalize(text) || text.length > 40) return false;
  if (bank.some((e) => e.text === text)) return true;
  const { aksharas, unknown } = segment(text);
  if (unknown.length || aksharas.length !== 1 || aksharas[0].text !== text) return false;
  return GROUPS.some((g) => {
    const learned = learnedKeys(g);
    return aksharas[0].parts.every((p) => learned.has(p));
  });
}
