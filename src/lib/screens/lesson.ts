import data from "../../../data/lessons/lessons.json";
import { apTextbookOrder, checkStory, wordsOf, type PartKey } from "../engine";
import type { Bi } from "../i18n";
import { partLabel } from "./assessment";

/** A textbook lesson the teacher reads from the printed book. We keep only our own summary of each part. */
export interface Lesson {
  id: string;
  title: string;
  book: string;
  /** AI models that wrote the lines. */
  models: string[];
  /** True once a Telugu speaker has checked every line in it. Wrong lines are taken out, so a slot can be empty. */
  checked: boolean;
  /** lines[group]: what the AI wrote for that group, best first. */
  parts: { what: string; lines: string[][] }[];
}
export const LESSONS = data as Lesson[];
/** Lessons a teacher made live only on their device. */
export const isOwnId = (id: string) => /^own-[a-z0-9-]{1,60}$/.test(id);
export const getLesson = (id: string) => LESSONS.find((l) => l.id === id);

export interface LessonGroup extends Bi {
  id: "yellow" | "blue" | "green";
  /** Class 1 letter lessons this group has finished. */
  known: number;
  learned: ReadonlySet<PartKey>;
}
const upTo = (known: number): ReadonlySet<PartKey> =>
  new Set(apTextbookOrder.steps.filter((s) => s.step <= known).flatMap((s) => s.parts));

/** Colours, not ranks. */
export const LESSON_GROUPS: LessonGroup[] = [
  { id: "yellow", te: "పసుపు గుంపు", en: "Yellow group", known: 9, learned: upTo(9) }, // CHECK(telugu)
  { id: "blue", te: "నీలం గుంపు", en: "Blue group", known: 15, learned: upTo(15) }, // CHECK(telugu)
  { id: "green", te: "ఆకుపచ్చ గుంపు", en: "Green group", known: 19, learned: upTo(19) }, // CHECK(telugu)
];

export const MAX_WORDS = 5;

/** What stops a line from being used, or null when the group can read all of it. */
export function lineProblem(line: string, group: LessonGroup): { reason: "empty" | "long" | "letters"; letters: string[] } | null {
  const words = wordsOf(line);
  if (!words.length) return { reason: "empty", letters: [] };
  if (words.length > MAX_WORDS) return { reason: "long", letters: [] };
  const check = checkStory([line], group.learned);
  if (check.readable) return null;
  const letters = check.words.filter((w) => !w.ok).flatMap((w) => [...w.missing.map(partLabel), ...w.unknown]);
  return { reason: "letters", letters: [...new Set(letters)] };
}

/** lines[part][group], one line each. An empty string is a gap the teacher can fill. */
export type LessonLines = string[][];
export const draftLines = (lesson: Lesson): LessonLines => lesson.parts.map((p) => p.lines.map((l) => l[0] ?? ""));

export function withLine(lines: LessonLines, part: number, group: number, line: string): LessonLines {
  return lines.map((row, p) => (p === part ? row.map((old, g) => (g === group ? line : old)) : row));
}

/** A saved copy is used only while it still fits the lesson and every line is readable. */
export function validLines(lesson: Lesson, lines: unknown): lines is LessonLines {
  return Array.isArray(lines) && lines.length === lesson.parts.length && lines.every((row) =>
    Array.isArray(row) && row.length === LESSON_GROUPS.length && row.every((line, g) =>
      typeof line === "string" && (line === "" || !lineProblem(line, LESSON_GROUPS[g]))));
}

/** Text the voice may say for a lesson: one short Telugu line, nothing else. */
export function lessonLine(text: string): boolean {
  const words = wordsOf(text);
  return text.length <= 80 && words.length > 0 && words.length <= MAX_WORDS && /^[\u0c00-\u0c7f\s.,!?]+$/u.test(text);
}
