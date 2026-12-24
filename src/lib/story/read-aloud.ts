/**
 * Stories the TEACHER reads aloud. Sensei's full writer prompt, with no letter limit, so these
 * are NOT decodable and must never be shown as a child's reading story.
 */
import { StoryParseError } from "./parse";
import { TEACHER_PROMPT } from "./teacher-prompt";
import type { ModelAdapter, ModelPrompt } from "./types";

export type Grade = 1 | 2 | 3;
export const GRADE_SENTENCES: Record<Grade, [number, number]> = { 1: [3, 4], 2: [4, 6], 3: [6, 8] };

export interface ReadAloudStory {
  title: string;
  sentences: string[];
  moral: string;
}

export const READ_ALOUD_SYSTEM = [
  TEACHER_PROMPT,
  "GRADE-WISE COMPLEXITY:",
  "Grade 1: 3–4 sentences, very basic words.",
  "Grade 2: 4–6 sentences, familiar vocabulary.",
  "Grade 3: 6–8 sentences, simple everyday vocabulary.",
  "Keep it safe and kind: no violence, fear, death, weapons, romance, politics, religion or caste.",
  "Never use the name of a real person, school or place.",
  'OUTPUT FORMAT: reply with JSON only: {"title": "title in Telugu", "sentences": ["one story sentence in Telugu"], "moral": "moral in Telugu"}',
].join("\n");

export const readAloudPrompt = (grade: Grade, theme: string): ModelPrompt => ({
  system: READ_ALOUD_SYSTEM,
  user: `Grade: ${grade}\nTheme: ${theme}\nLanguage: Telugu\nDifficulty: Easy`,
});

const TELUGU = /[\u0c05-\u0c39]/u;

export function parseReadAloud(raw: string): ReadAloudStory {
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  } catch {
    throw new StoryParseError("Reply is not valid JSON");
  }
  const text = (v: unknown) => (typeof v === "string" ? v.trim().normalize("NFC") : "");
  const title = text(json.title);
  const moral = text(json.moral).replace(/^నీతి\s*[:：-]\s*/, "");
  const sentences = Array.isArray(json.sentences) ? json.sentences.map(text).filter(Boolean) : [];
  if (![title, moral, ...sentences].every((line) => TELUGU.test(line)))
    throw new StoryParseError("Title, sentences and moral need Telugu text");
  if (sentences.length < 2 || sentences.length > 12) throw new StoryParseError("Wrong story length");
  return { title, sentences, moral };
}

/** One retry when the length does not suit the class; then the closer of the two is kept. */
export async function writeReadAloud(adapter: ModelAdapter, grade: Grade, theme: string): Promise<ReadAloudStory> {
  const [min, max] = GRADE_SENTENCES[grade];
  const off = (s: ReadAloudStory) => Math.max(min - s.sentences.length, s.sentences.length - max, 0);
  const prompt = readAloudPrompt(grade, theme);
  const first = parseReadAloud(await adapter.complete(prompt));
  if (!off(first)) return first;
  try {
    const second = parseReadAloud(await adapter.complete({
      ...prompt, user: `${prompt.user}\nThe story must have ${min} to ${max} sentences.`,
    }));
    return off(second) < off(first) ? second : first;
  } catch {
    return first;
  }
}
