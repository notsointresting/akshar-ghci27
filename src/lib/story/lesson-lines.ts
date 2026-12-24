/**
 * Lines for a real textbook lesson. The teacher reads the lesson from the printed book; the AI only
 * gets what happens in each part, in our own words, and writes each reading group's line for it.
 * The book's text is never needed, shown or stored. No line leaves here without passing the engine.
 */
import { wordsOf } from "../engine/segment";
import { CLASS_PARTS, MAX_LINE_WORDS, json, readerOf, tidy, type ClassGroup } from "./class-story";
import { StoryParseError } from "./parse";
import type { Checker, ModelAdapter, ModelPrompt } from "./types";

/** Readable choices kept for each slot, best first, so the teacher can swap a line. */
const CHOICES = 3;
/** With fewer readable lines than this in any part, a group's lines are asked for once more. */
const ENOUGH = 3;

export interface Lesson {
  title: string;
  /** What happens in each part, in our own words. */
  parts: string[];
  /** Single words from the lesson with their meaning. */
  words: [string, string][];
}
export interface LessonLines {
  provider: string;
  /** parts[part][group]: up to three lines, best first. Empty when nothing readable fits. */
  parts: string[][][];
  /** Lines the engine threw out, by group: shows how often the AI breaks the letter rule. */
  refused: string[][];
}

const RULES = [
  "A Telugu primary-school teacher reads a textbook lesson aloud, one part at a time.",
  "After each part a group of beginning readers reads one very short line of its own.",
  "Write natural, correct, everyday Telugu, the way people speak in Telangana. Never invent a word.",
  "Match every verb to who does it: -ాడు for one man or boy; -ింది for one girl, woman, animal or thing;",
  "-ారు for people together or an elder; -ాయి for several animals or things. Add కు, ని, లో when the noun needs it.",
  "The children know only the letters and vowel signs that appear in the given words.",
  "Use the lesson words first, then the other words. You may use another common Telugu word only if every",
  "letter and vowel sign in it appears in the given words. Never use a conjunct (ottu) that is not in them.",
].join("\n");

const REPLY = [
  `Give 8 different lines for each of the ${CLASS_PARTS} parts, best first.`,
  'Reply with JSON only: {"parts": [[...8], [...8], [...8], [...8], [...8]]}',
];

const LINES_SYSTEM = [
  RULES,
  `Each line has 2 to ${MAX_LINE_WORDS} words and is true at that moment of the lesson.`,
  "Mix two kinds: what just happened (who, then a verb), and the words someone in the lesson calls out or",
  "asks at that moment, like \"నాయనా! రా! రా!\". Name the right person or animal from that part.",
  "Do not tell something that happens only in a later part.",
  ...REPLY,
].join("\n");

/** For a group that knows too few letters for verbs. */
const SOUNDS_SYSTEM = [
  RULES,
  "This group knows very few letters. Its line is 1 to 3 words: a sound really heard at that moment, a feeling",
  "in it (a heart beating, shivering), a short call, or the thing that part is about.",
  "Look at each part on its own. The same line may come back in parts where it is true again, but not in all.",
  ...REPLY,
].join("\n");

const PICK_SYSTEM = [
  "You are a strict Telugu primary-school teacher. For each numbered slot, rank the children's lines that",
  "are right for that part of the lesson: true at that moment, real Telugu words, correct verb form, natural.",
  "Leave out a line that names the wrong person or animal, lacks a needed కు, ని or లో, or would fit any story.",
  "A sound is right only when something in that part really makes it, or someone really feels it.",
  "Read in order, one group's first lines should tell the lesson. Avoid the same first line twice in a group.",
  `Give up to ${CHOICES} numbers for a slot, best first. Leave out every wrong line, even if that leaves none.`,
  'Reply with JSON only: {"picks": {"1": [n, n, n], "2": [], ...}}',
].join("\n");

const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(tidy) : []);

/** Writes every group's lines, then asks once more for the parts where no line was right. */
export async function writeLessonLines(
  adapter: ModelAdapter, checker: Checker, lesson: Lesson, groups: ClassGroup[], thinking?: ModelPrompt["thinking"],
): Promise<LessonLines> {
  const first = await writeOnce(adapter, checker, lesson, groups, thinking);
  const gaps = groups.map((_, g) => first.parts.flatMap((part, p) => (part[g].length ? [] : [p])));
  if (!gaps.some((g) => g.length)) return first;
  try {
    const more = await writeOnce(adapter, checker, lesson, groups, thinking, gaps);
    return {
      provider: first.provider,
      refused: first.refused.map((lines, g) => [...new Set([...lines, ...more.refused[g]])]),
      parts: first.parts.map((part, p) => part.map((lines, g) => (lines.length ? lines : more.parts[p][g]))),
    };
  } catch {
    return first; // The gaps stay for the teacher to fill; the lines we have are not lost.
  }
}

/** gaps[group]: write only these parts, for a second try. */
async function writeOnce(
  adapter: ModelAdapter, checker: Checker, lesson: Lesson, groups: ClassGroup[],
  thinking: ModelPrompt["thinking"], gaps?: number[][],
): Promise<LessonLines> {
  if (lesson.parts.length !== CLASS_PARTS) throw new Error(`A lesson needs ${CLASS_PARTS} parts`);
  const story = `Lesson: ${lesson.title}\n${lesson.parts.map((p, i) => `${i + 1}. ${p}`).join("\n")}`;
  const readers = groups.map((g) => readerOf(checker, g, lesson.words));

  const refused: string[][] = groups.map(() => []);
  const slots = (await Promise.all(readers.map(async ({ keep, unknown, sentences, own, vocabulary }, g) => {
    const wanted = gaps?.[g] ?? lesson.parts.map((_, part) => part);
    if (!wanted.length || (!own.length && !vocabulary.length)) return [];
    const system = sentences ? LINES_SYSTEM : SOUNDS_SYSTEM;
    const user = `${story}\n\nLesson words: ${own.join(", ") || "none"}\nOther words: ${vocabulary.join(", ")}`;
    const lines: string[][] = lesson.parts.map(() => []);
    let again = gaps
      ? `\n\nWrite only for parts ${wanted.map((p) => p + 1).join(", ")} and give [] for the others. Earlier lines for these parts were ` +
        "wrong for that moment. Look at who is there and what they do, and say one small thing that is true."
      : "";
    for (let round = 0; round < 2; round++) {
      try {
        const reply = json(await adapter.complete({ system, user: user + again, temperature: 0.6, thinking }));
        const parts = Array.isArray(reply.parts) ? reply.parts : [];
        wanted.forEach((part) => {
          const drafts = list(parts[part]).filter((l) => wordsOf(l).length >= (sentences ? 2 : 1));
          lines[part] = [...new Set([...lines[part], ...keep(drafts)])];
          refused[g].push(...drafts.filter((l) => unknown(l).length));
        });
      } catch (e) {
        // One group's broken reply leaves that group's lines empty; the others still get theirs.
        if (!(e instanceof StoryParseError)) throw e;
      }
      const thin = wanted.flatMap((part) => (lines[part].length < ENOUGH ? [part + 1] : []));
      if (!thin.length) break;
      const bad = [...new Set(refused[g].flatMap(unknown))].slice(0, 40).join(", ");
      again = `\n\nParts ${thin.join(", ")} still need new lines.${bad ? ` The children cannot read these words, so do not use them: ${bad}` : ""}`;
    }
    return lines.map((found, part) => ({ g, part, lines: found }));
  }))).flat().filter((s) => s.lines.length);

  let picks: Record<string, unknown> = {};
  if (slots.length) {
    const choices = slots.map((s, n) => `Slot ${n + 1} (group ${s.g + 1}, part ${s.part + 1}): ` +
      s.lines.map((l, k) => `${k + 1}) ${l}`).join("  ")).join("\n");
    const reply = json(await adapter.complete({ system: PICK_SYSTEM, user: `${story}\n\n${choices}`, temperature: 0, thinking }));
    if (reply.picks && typeof reply.picks === "object") picks = reply.picks as Record<string, unknown>;
  }
  const chosen = slots.map((s, n) => {
    const ranked = [picks[n + 1]].flat().map((k) => s.lines[Number(k) - 1]).filter(Boolean);
    return { ...s, lines: [...new Set(ranked)].slice(0, CHOICES) };
  });

  return {
    provider: adapter.name,
    refused: refused.map((lines) => [...new Set(lines)]),
    parts: lesson.parts.map((_, part) => groups.map((_, g) =>
      chosen.find((s) => s.g === g && s.part === part)?.lines ?? [])),
  };
}
