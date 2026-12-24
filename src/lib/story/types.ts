import type { PartKey, StoryCheck, WordCheck } from "../engine/types";

export interface StoryRequest {
  /** Parts the group has learned, e.g. "C:క". Sent to the model as plain letters. */
  learnedParts: string[];
  /** A subset of the learned parts to repeat. No individual identifiers or marks. */
  practiceParts?: string[];
  /** Safe words from the word bank the model may lean on. Must all be readable. */
  wordBank: string[];
  theme: string;
  /** Problem words from the last failed check, for repair rounds. */
  repairNotes?: string;
  /** Words the child must already know by sight (heart words), allowed as-is. */
  heartWords?: string[];
}

export interface Story {
  title: string;
  sentences: string[];
  /** Exactly 3 comprehension questions. */
  questions: string[];
}

export type StoryProvider = "openrouter" | "gemini" | "groq";

/** A model adapter turns a prompt into raw text (expected to be JSON). Swappable and mockable. */
export interface ModelAdapter {
  name: string;
  complete(prompt: ModelPrompt): Promise<string>;
}

export interface ModelPrompt {
  system: string;
  user: string;
  /** Sampling temperature, where the adapter supports choosing it. */
  temperature?: number;
  /** Pictures to read, in order, as base64 JPEG. Gemini only. */
  images?: string[];
  /** How long the model may think, where the adapter supports choosing it. Gemini only. */
  thinking?: "low" | "medium" | "high";
}

/** The slice of the engine this module needs. Injected so tests and the engine can evolve apart. */
export interface Checker {
  checkStory(sentences: string[], learned: ReadonlySet<PartKey>): StoryCheck;
  checkWord(word: string, learned: ReadonlySet<PartKey>): WordCheck;
}

export interface LoopRound {
  round: number;
  readable: boolean;
  score: number;
  badWords: string[];
  error?: string;
}

export interface LoopResult {
  story: Story;
  check: StoryCheck;
  questionsCheck: StoryCheck;
  /** Final verdict: every word passes the engine or is an allowed heart word, and not too many were swapped. */
  readable: boolean;
  /** True when the word-bank fill replaced so many words that the story must not be shown. */
  tooManySwaps: boolean;
  /** Model rounds used (1..maxRounds). */
  rounds: number;
  /** True when word-bank swap-in was needed after the model rounds failed. */
  usedWordBankFill: boolean;
  /** Words the fill replaced, so the teacher review screen can flag them. */
  swapped: { from: string; to: string }[];
  history: LoopRound[];
  provider: string;
}
