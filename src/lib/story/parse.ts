import type { Story } from "./types";

export class StoryParseError extends Error {}

/** Strip code fences and surrounding prose, then parse and validate the model's JSON. */
export function parseStory(raw: string): Story {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new StoryParseError("No JSON object in reply");
  let json: unknown;
  try {
    json = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new StoryParseError("Reply is not valid JSON");
  }
  const o = json as Record<string, unknown>;
  const strings = (v: unknown) =>
    Array.isArray(v) && v.every((x) => typeof x === "string")
      ? v.map((x: string) => x.trim().normalize("NFC"))
      : [];
  const title = typeof o.title === "string" ? o.title.trim().normalize("NFC") : "";
  const sentences = strings(o.sentences);
  const questions = strings(o.questions);
  if (!title) throw new StoryParseError("Missing title");
  if (sentences.length < 5 || sentences.length > 8)
    throw new StoryParseError(`Need 5 to 8 sentences, got ${sentences.length}`);
  if (questions.length !== 3)
    throw new StoryParseError(`Need exactly 3 questions, got ${questions.length}`);
  if (![title, ...sentences, ...questions].every((line) => /[\u0c05-\u0c39\u0c58-\u0c5a\u0c60-\u0c61]/u.test(line)))
    throw new StoryParseError("Every title, sentence and question needs Telugu text");
  return { title, sentences, questions };
}
