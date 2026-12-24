/**
 * Class stories: the teacher reads a rich, connected story aloud, and each reading group has one
 * short line under every part, made only of letters it has learned. The teacher's text carries the
 * plot and is NOT letter-checked; no child line leaves here without passing the engine.
 */
import storyWords from "../../../data/wordbank/story-words.json";
import { wordsOf } from "../engine/segment";
import type { PartKey, WordBank } from "../engine/types";
import { StoryParseError } from "./parse";
import { TEACHER_PROMPT } from "./teacher-prompt";
import type { Checker, ModelAdapter } from "./types";

const BANK = (storyWords as WordBank).words;
export const CLASS_PARTS = 5;
export const MAX_LINE_WORDS = 5;

/** Sound words let a group with few letters join in. CHECK(telugu): the words and their meanings. */
export const SOUND_WORDS: [string, string][] = [
  ["టప టప", "drops falling"], ["గల గల", "water or bangles"], ["జల జల", "water flowing"],
  ["గబ గబ", "hurrying"], ["చక చక", "quickly, neatly"], ["పక పక", "laughing"],
  ["దడ దడ", "banging, heart beating"], ["గణ గణ", "bell ringing"], ["కిల కిల", "birds, giggling"],
  ["మిల మిల", "shining"], ["పద పద", "come on, let us go"], ["కలకలం", "noise, uproar"],
  ["గడ గడ", "shivering"], ["లబ లబ", "wailing"], ["దబ దబ", "hurrying"], ["టక టక", "knocking, footsteps"],
];

/** Simple things that happen in stories, missing from the word bank. CHECK(telugu). */
export const EVENT_VERBS: [string, string][] = [
  ["కదిలింది", "it moved"], ["ఆగింది", "it stopped"], ["సాగింది", "it went on"], ["జారింది", "it slipped"],
  ["తగిలింది", "it hit"], ["వాలింది", "it perched"], ["పగిలింది", "it broke"], ["ఎగిరింది", "it flew"],
  ["మోగింది", "it rang"], ["దొరికింది", "it was found"],
];
/** A group with fewer verbs than this reads things and sounds; the others read small sentences. */
const MIN_VERBS = 6;

export interface ClassGroup {
  /** Reading group name, never a child's name. */
  id: string;
  learnedParts: string[];
}
export interface ClassPart {
  teacher: string;
  /** One line per group, in group order. Null when no readable line was found. */
  lines: (string | null)[];
}
export interface ClassStory {
  title: string;
  moral: string;
  parts: ClassPart[];
  provider: string;
}

const STORY_SYSTEM = [
  TEACHER_PROMPT,
  "The teacher reads this story aloud to the whole class, and children join in after every part.",
  `Write exactly ${CLASS_PARTS} parts: 1 beginning, 2 an action, 3 a small problem, 4 the problem is solved, 5 a happy ending.`,
  "Work in this order. First write 5 events that already make one connected story on their own: each event",
  "follows from the one before. An event is a tiny sentence of 2 to 4 words, a noun first and a verb last,",
  "like \"వాన పడింది\" or \"పడవ ఆగింది\". Use ONLY the event words given. The verb must agree with who does it.",
  "Then write what the teacher reads for each event: 1 or 2 rich, natural sentences that tell that same event.",
  "The teacher's sentences may use any everyday Telugu word, in Telugu script only.",
  "Keep it safe and kind: no violence, fear, death, weapons, romance, politics, religion or caste.",
  'Reply with JSON only: {"title": "Telugu", "events": ["Telugu", ...5], "parts": ["Telugu", ...5], "moral": "Telugu"}',
].join("\n");

const LINES_SYSTEM = [
  "You write the children's lines for a Telugu story that a teacher reads aloud.",
  "After the teacher reads a part, a beginning reader reads one very short line about that same part.",
  "Use ONLY words from the given list. You may add ని, కు, లో or తో to a noun.",
  `Each line has 1 to ${MAX_LINE_WORDS} words, is true in that part of the story, and is natural, correct Telugu.`,
  "Say what happens: a noun, then a verb that agrees with it, like \"వాన పడింది\" or \"పడవ ఆగింది\".",
  "Only when the list has no verb that fits, write the thing the part is about, or a sound really heard in it.",
  "Never write only a person's name.",
  `Give 6 different lines for each of the ${CLASS_PARTS} parts, best first.`,
  'Reply with JSON only: {"parts": [[...6], [...6], [...6], [...6], [...6]]}',
].join("\n");

const PICK_SYSTEM = [
  "You are a strict Telugu primary-school teacher. For each numbered slot, pick the one child line that",
  "best fits what the teacher just read: true at that moment, natural Telugu, correct verb form.",
  "Prefer a line that says what happens over a single word. Read in order, one group's lines should tell the story.",
  "Across the slots of one group, avoid picking the same line twice.",
  "Use 0 when every choice is wrong or does not fit.",
  'Reply with JSON only: {"picks": {"1": n, "2": n, ...}}',
].join("\n");

const TELUGU = /[\u0c05-\u0c39]/u;
/** Models sometimes slip in a letter from a neighbouring script (ಟ for ట). */
const OTHER_LETTER = /(?!\p{Script=Telugu})\p{L}/u;
const text = (v: unknown) => (typeof v === "string" ? v.trim().normalize("NFC") : "");

export function json(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    if (value && typeof value === "object") return value;
  } catch { /* reported below */ }
  throw new StoryParseError("Reply is not valid JSON");
}

export function parseTeacherStory(raw: string): { title: string; events: string[]; parts: string[]; moral: string } {
  const reply = json(raw);
  const title = text(reply.title);
  const moral = text(reply.moral).replace(/^నీతి\s*[:：-]\s*/, "");
  const parts = Array.isArray(reply.parts) ? reply.parts.map(text) : [];
  const events = Array.isArray(reply.events) ? reply.events.map(tidy) : [];
  if (parts.length !== CLASS_PARTS || ![title, moral, ...parts].every((t) => TELUGU.test(t) && !OTHER_LETTER.test(t)))
    throw new StoryParseError(`Need a Telugu title, moral and ${CLASS_PARTS} parts`);
  return { title, events, parts, moral };
}

/** Tidies a line: drops quote marks, joins a case ending written as its own word, and ends it once. */
export function tidy(line: unknown): string {
  const s = text(line).replace(/["“”‘’']/g, "").trim().replace(/ (ను|ని|కు|కి|లో|తో)(?=[ .?!]|$)/g, "$1");
  return s && (/[.?!]$/.test(s) ? s : `${s}.`);
}

/** What one group can read: its word list, and which lines it may be given. */
export function readerOf(checker: Checker, group: ClassGroup, extra: [string, string][] = []) {
  const learned: ReadonlySet<PartKey> = new Set(group.learnedParts);
  const reads = (line: string) => {
    const words = wordsOf(line);
    return words.length > 0 && words.length <= MAX_LINE_WORDS && checker.checkStory([line], learned).readable;
  };
  const glossed = (list: [string, string][], note = "") =>
    list.filter(([w]) => reads(w)).map(([w, gloss]) => `${w} (${note}${gloss})`);
  const bank = BANK.filter((e) => reads(e.text));
  const verbs = glossed(EVENT_VERBS);
  const names = new Set(bank.filter((e) => e.tags?.includes("hero")).map((e) => e.text));
  const sentences = verbs.length + bank.filter((e) => e.tags?.[0]?.startsWith("verb")).length >= MIN_VERBS;
  /** Readable, and says something: a name alone tells the child nothing. */
  const allows = (line: string) => reads(line) && !(wordsOf(line).length === 1 && names.has(wordsOf(line)[0]));
  /** Readable lines, dropping single words when the group can already read small sentences. */
  const keep = (lines: string[]) => {
    const ok = [...new Set(lines)].filter((line) => line && allows(line));
    const full = ok.filter((line) => wordsOf(line).length > 1);
    return sentences && full.length ? full : ok;
  };
  const own = glossed(extra);
  const words = [...bank.map((e) => `${e.text} (${e.gloss})`), ...verbs];
  const unknown = (line: string) => checker.checkStory([line], learned).words.filter((w) => !w.ok).map((w) => w.word);
  return { keep, unknown, sentences, own, vocabulary: [...words, ...glossed(SOUND_WORDS, "sound: ")] };
}

export async function writeClassStory(
  adapter: ModelAdapter, checker: Checker, theme: string, groups: ClassGroup[],
): Promise<ClassStory> {
  const readers = groups.map((g) => readerOf(checker, g));

  // Events come from the words of the least advanced group that can read sentences, so the plot itself
  // is something children can read. Groups below that join in with its things and sounds.
  const byWords = [...readers].sort((a, b) => a.vocabulary.length - b.vocabulary.length);
  const base = byWords.find((r) => r.sentences) ?? byWords[byWords.length - 1];
  const prompt = {
    system: STORY_SYSTEM,
    user: `Theme: ${theme}\nEvent words: ${base.vocabulary.join(", ")}\n` +
      `The youngest readers know only these, so let two or three that suit the theme matter in the story: ${byWords[0].vocabulary.join(", ")}`,
    temperature: 0.7,
  };
  let teacher: ReturnType<typeof parseTeacherStory>;
  try {
    teacher = parseTeacherStory(await adapter.complete(prompt));
  } catch (e) {
    if (!(e instanceof StoryParseError)) throw e;
    teacher = parseTeacherStory(await adapter.complete(prompt));
  }
  const story = teacher.parts.map((p, i) => `${i + 1}. ${p}`).join("\n");

  // One group's failed reply leaves that group's lines empty; it must not lose the whole story.
  const pools = await Promise.all(readers.map(async ({ keep, vocabulary }) => {
    // The story's own events are the first choice for every group that can read them.
    const empty = teacher.parts.map((_, i) => keep(teacher.events[i] ? [teacher.events[i]] : []));
    if (!vocabulary.length) return empty;
    try {
      const reply = json(await adapter.complete({
        system: LINES_SYSTEM, user: `Story:\n${story}\n\nWords: ${vocabulary.join(", ")}`, temperature: 0.6,
      }));
      const parts = Array.isArray(reply.parts) ? reply.parts : [];
      return empty.map((_, i) => {
        const lines = Array.isArray(parts[i]) ? parts[i].map(tidy) : [];
        return keep([teacher.events[i] ?? "", ...lines]);
      });
    } catch (e) {
      if (e instanceof StoryParseError) return empty;
      throw e;
    }
  }));

  const slots = pools.flatMap((parts, g) => parts.map((lines, p) => ({ g, p, lines })));
  const open = slots.filter((s) => s.lines.length);
  let picks: Record<string, unknown> = {};
  if (open.length) {
    const list = open.map((s, n) =>
      `Slot ${n + 1} (group ${s.g + 1}, part ${s.p + 1}): ${s.lines.map((l, k) => `${k + 1}) ${l}`).join("  ")}`).join("\n");
    const reply = json(await adapter.complete({ system: PICK_SYSTEM, user: `Story:\n${story}\n\n${list}`, temperature: 0 }));
    if (reply.picks && typeof reply.picks === "object") picks = reply.picks as Record<string, unknown>;
  }
  const chosen = new Map(open.map((s, n) => [`${s.g}:${s.p}`, s.lines[Number(picks[n + 1]) - 1] ?? null]));

  return {
    title: teacher.title, moral: teacher.moral, provider: adapter.name,
    parts: teacher.parts.map((part, p) => ({
      teacher: part, lines: groups.map((_, g) => chosen.get(`${g}:${p}`) ?? null),
    })),
  };
}
