/** A learned "part" key, e.g. "C:క" (consonant), "V:అ" (vowel), "S:ా" (vowel sign),
 *  "H:ర" (vattu: virama + consonant), "M:ం" (sunna / visarga / chandrabindu). */
export type PartKey = string;

/** One written syllable (akshara): a vowel, or consonant(s) + optional vowel sign + optional modifier. */
export interface Akshara {
  text: string;
  /** Part keys needed to read it, in reading order. */
  parts: PartKey[];
  /** True for a conjunct (consonant + vattu), the hard shapes for a beginner. */
  complex: boolean;
}

export interface WordCheck {
  word: string;
  ok: boolean;
  /** Parts the child has not learned yet. */
  missing: PartKey[];
  /** Characters the engine does not recognise at all (always a reject). */
  unknown: string[];
  /** True when the word is on the teacher-approved heart-word list and was let through whole. */
  heart?: boolean;
}

export interface StoryCheck {
  readable: boolean;
  /** Share of words that pass, 0..1. */
  score: number;
  words: WordCheck[];
  /** Heart words used, and their share of all words (0..1). */
  heartWords?: string[];
  heartShare?: number;
  /** Set when readable is false only because heart words exceed the cap. */
  heartCapExceeded?: boolean;
}

export type PartKind = "C" | "V" | "S" | "H" | "M";

export interface OrderStep {
  step: number;
  /** Parts first taught at this step (cumulative learning is computed, not stored). */
  parts: PartKey[];
  label?: string;
}

export interface AksharaOrder {
  id: string;
  name: string;
  /** "draft" until a Telugu teacher has checked it; "placeholder" if not from a real source yet. */
  status: "draft" | "placeholder" | "reviewed";
  source: string;
  notes?: string;
  steps: OrderStep[];
}

export interface WordBankEntry {
  text: string;
  /** English gloss, for the teacher only. */
  gloss?: string;
  tags?: string[];
  /** Teacher-approved whole word, shown in a different colour (e.g. ఉంది). */
  heart?: boolean;
  /** Has a native Telugu speaker checked it? */
  reviewed?: boolean;
}

export interface WordBank {
  version: 1;
  source: string;
  licence: string;
  words: WordBankEntry[];
}

export interface StoryMeasures {
  sentences: number;
  words: number;
  aksharas: number;
  aksharasPerSentence: number;
  complexAksharas: number;
  /** complexAksharas / aksharas, 0..1. */
  complexShare: number;
  /** Every distinct part used in the story. */
  partsUsed: PartKey[];
}
