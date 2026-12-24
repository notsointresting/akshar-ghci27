/**
 * Sentence-pool story writer. A model that is asked for a whole story under a letter limit
 * usually slips in an untaught letter or falls back to word salad. So the work is split:
 * the model writes many short candidate sentences for five story beats, the engine drops
 * every sentence a child cannot read, and the model only picks one sentence per beat.
 * The story is then readable by construction, and the model never edits the picked text.
 */
import storyWords from "../../../data/wordbank/story-words.json";
import { wordsOf } from "../engine/segment";
import type { PartKey, WordBank } from "../engine/types";
import { NoUsableStoryError } from "./loop";
import { TEACHER_PROMPT } from "./teacher-prompt";
import type { Checker, LoopResult, ModelAdapter, Story, StoryRequest } from "./types";

const BANK = (storyWords as WordBank).words;
/** Below this many readable verbs there is nothing to build a story from. */
export const MIN_VERBS = 6;
const PARTS = 5;

const WRITE_SYSTEM = [
  "మీరు తెలుగు ఒకటో తరగతి వాచక రచయిత. సహజమైన, వ్యాకరణం సరైన తెలుగు మాత్రమే.",
  "ఇచ్చిన పదాల జాబితా వాడండి. పదాల చివర ని, కు, లో, తో చేర్చవచ్చు. ప్రతి వాక్యం 2 నుంచి 4 పదాలు. భయం, హింస వద్దు.",
  "కర్తకు తగిన క్రియ రూపం వాడండి (బాబు తీశాడు, పాప తీసింది, వారు తీశారు).",
  "కథకు 5 భాగాలు: 1 మొదలు, 2 ఒక పని, 3 చిన్న సమస్య (ఉదా: కింద పడింది), 4 సమస్య తీరడం, 5 సంతోషమైన ముగింపు.",
  "ప్రతి భాగానికి 8 వేరు వేరు వాక్యాలు ఇవ్వండి. ఏ భాగంలోని ఏ వాక్యం ఎంచుకున్నా కథ కలిసి అర్థం రావాలి.",
  'JSON మాత్రమే: {"thing": "కథలోని ఒకే వస్తువు", "parts": [[...8], [...8], [...8], [...8], [...8]]}',
].join("\n");

// The rules below also ask for a moral and finished prose, so the JSON shape above gets the last word.
const GUIDED_SYSTEM = `${TEACHER_PROMPT}\n\n${WRITE_SYSTEM}`;

const PROOF_SYSTEM =
  "You proofread numbered Telugu sentences for a Class 1 reader. List the numbers of sentences that " +
  "are ungrammatical, use a wrong verb form for the subject, use a word wrongly, or make no sense. " +
  'Reply JSON only: {"bad": [numbers]}';

const PICK_SYSTEM =
  "You build a Telugu story for a 6 year old. You get candidate sentences for 5 story parts. " +
  "Choose exactly one per part so the 5 sentences read as ONE clear, logical, grammatical story " +
  '(cause then effect), with no repeated sentence. Reply JSON only: {"picks": [n1,n2,n3,n4,n5]}, ' +
  "where each n is the number inside that part.";

// Grammatical sentences about the same person are not a story, so connection is judged on its own.
const JUDGE_SYSTEM =
  "You check a numbered Telugu story for a young reader. It is a story only if every sentence after the " +
  "first follows from an earlier one, nothing appears from nowhere, there is one problem or wish, and the " +
  "last sentence ends it. " +
  'Reply JSON only: {"breaks": [numbers of sentences that do not follow], "ending": true|false, "grammar": true|false}';

/** Passes only a story with no break, a real ending and correct grammar. */
const connected = (r: Record<string, unknown>) =>
  Array.isArray(r.breaks) && !r.breaks.length && r.ending === true && r.grammar === true;

function json(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  } catch {
    return {};
  }
}

/** Run the calls together and keep the replies that arrived. */
async function replies(adapter: ModelAdapter, system: string, user: string, temperatures: number[]) {
  const done = await Promise.allSettled(
    temperatures.map((temperature) => adapter.complete({ system, user, temperature })),
  );
  const ok = done.flatMap((r) => (r.status === "fulfilled" ? [json(r.value)] : []));
  if (!ok.length) throw (done[0] as PromiseRejectedResult).reason;
  return ok;
}

/** Two lines that differ only in "a / that / this" or an object ending (బంతి, బంతిని) read as a repeat. */
const gist = (line: string) => wordsOf(line).filter((w) => !["ఒక", "ఆ", "ఈ"].includes(w))
  .map((w) => w.replace(/(?<=..)(ని|ను)$/, "")).join(" ");

/** How many sentences end in a verb an earlier one already used. */
const repeatedVerbs = (sentences: string[]) =>
  sentences.length - new Set(sentences.map((s) => wordsOf(s).at(-1))).size;

/** Tidies a model's line, joining a case ending written as its own word ("బంతి ని" to "బంతిని"). */
const sentence = (line: unknown) =>
  String(line).trim().replace(/ (ను|ని|కు|కి|లో|తో)(?=[ .?!।]|$)/g, "$1").replace(/[\s.?!।]*$/, ".");

/** Yes/no questions made from the story's own past-tense sentences: తీశాడు -> తీశాడా? */
export function questionsFrom(sentences: string[]): string[] {
  return sentences.flatMap((s) => {
    // Past-tense verb endings only, so a sentence ending in a noun (గది, నది) is left alone.
    if (!/(ా(డు|రు|యి)|[ిుఉ]ంది|న్నది)\.$/.test(s)) return [];
    return [s.replace(/[ిు]\.$/, "ా?")];
  }).slice(0, 3);
}

export interface ComposeOptions {
  adapter: ModelAdapter;
  checker: Checker;
  attempts?: number;
  /** Picks the hero; tests pass a fixed value. */
  random?: () => number;
}

const usableWords = (reads: (w: string) => boolean) => BANK.filter((e) => reads(e.text));
const enoughVerbs = (words: typeof BANK) =>
  words.filter((e) => e.tags?.[0]?.startsWith("verb")).length >= MIN_VERBS;

/** Whether these letters give enough verbs to try at all. Makes no model call. */
export function canCompose(req: StoryRequest, checker: Checker): boolean {
  const learned: ReadonlySet<PartKey> = new Set(req.learnedParts);
  const heart = new Set(req.heartWords ?? []);
  return enoughVerbs(usableWords((w) => heart.has(w) || checker.checkWord(w, learned).ok));
}

export async function composeStory(req: StoryRequest, opts: ComposeOptions): Promise<LoopResult> {
  const { adapter, checker, attempts = 2, random = Math.random } = opts;
  const learned: ReadonlySet<PartKey> = new Set(req.learnedParts);
  const heart = new Set(req.heartWords ?? []);
  const reads = (w: string) => heart.has(w) || checker.checkWord(w, learned).ok;
  const readsAll = (line: string) => {
    const words = wordsOf(line);
    return words.length > 0 && words.every(reads);
  };

  const usable = usableWords(reads);
  if (!enoughVerbs(usable))
    throw new NoUsableStoryError("too_few_words_for_a_story");
  const heroes = usable.filter((e) => e.tags?.includes("hero")).map((e) => e.text);
  const hero = heroes[Math.floor(random() * heroes.length)];
  const vocabulary = [...new Set([...usable.map((e) => e.text), ...req.wordBank.filter(reads)])];
  const conjuncts = req.learnedParts.some((p) => p.startsWith("H:") && p !== "H:ష");
  const practice = (req.practiceParts ?? []).map((p) => p.slice(2)).join(" ");
  const user = [
    `విషయం: ${req.theme}`,
    hero ? `కథలో ఒకే పాత్ర: ${hero}.` : "",
    conjuncts ? "" : "ఒత్తులు, ద్విత్వాక్షరాలు ఉన్న పదాలు వద్దు (ఉదా: వెళ్ళాడు, పిల్లి, అమ్మ).",
    practice ? `వీలైనంత ఈ అక్షరాలు ఉన్న పదాలు వాడండి: ${practice}` : "",
    `పదాలు: ${vocabulary.join(", ")}`,
  ].filter(Boolean).join("\n");

  let accepted: { sentences: string[]; thing: string; attempt: number } | undefined;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const pools: string[][] = Array.from({ length: PARTS }, () => []);
    let thing = "";
    // With very few letters the fuller rules can leave nothing readable, so the retry drops them.
    const system = attempt === 1 ? GUIDED_SYSTEM : WRITE_SYSTEM;
    for (const reply of await replies(adapter, system, user, [0.4, 0.7, 0.9, 1])) {
      if (typeof reply.thing === "string" && !thing && readsAll(reply.thing)) thing = reply.thing.trim();
      if (!Array.isArray(reply.parts)) continue;
      reply.parts.slice(0, PARTS).forEach((lines, k) => {
        if (!Array.isArray(lines)) return;
        for (const line of lines.map(sentence)) {
          const n = wordsOf(line).length;
          if (n >= 2 && n <= 5 && readsAll(line) && !pools[k].includes(line)) pools[k].push(line);
        }
      });
    }
    if (pools.some((p) => !p.length)) continue;

    // Drop sentences the proofreader rejects, but never empty a part.
    const all = pools.flat();
    const [proof] = await replies(adapter, PROOF_SYSTEM, all.map((l, n) => `${n + 1}. ${l}`).join("\n"), [0]);
    const rejected = new Set(Array.isArray(proof.bad) ? proof.bad.map((n) => all[Number(n) - 1]) : []);
    pools.forEach((p, k) => {
      const kept = p.filter((l) => !rejected.has(l));
      if (kept.length) pools[k] = kept;
    });

    const list = pools
      .map((p, k) => `Part ${k + 1}:\n${p.map((l, n) => `${n + 1}. ${l}`).join("\n")}`)
      .join("\n");
    const stories = new Map<string, string[]>();
    for (const reply of await replies(adapter, PICK_SYSTEM, list, [0, 0.3, 0.6, 0.9])) {
      if (!Array.isArray(reply.picks)) continue;
      const picked = [...new Set(reply.picks.slice(0, PARTS).map((n, k) => pools[k][Number(n) - 1]))]
        .filter(Boolean);
      if (new Set(picked.map(gist)).size === PARTS && questionsFrom(picked).filter(readsAll).length === 3)
        stories.set(picked.join(" "), picked);
    }

    const judged = await Promise.allSettled(
      [...stories.values()].map(async (sentences) => {
        const numbered = sentences.map((l, n) => `${n + 1}. ${l}`).join("\n");
        const [reply] = await replies(adapter, JUDGE_SYSTEM, numbered, [0]);
        return { sentences, pass: connected(reply) };
      }),
    );
    const rated = judged.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (!rated.length && judged.length) throw (judged[0] as PromiseRejectedResult).reason;
    // Between stories that pass, the one with more different actions wins.
    const top = rated.filter((r) => r.pass)
      .sort((a, b) => repeatedVerbs(a.sentences) - repeatedVerbs(b.sentences))[0];
    if (top) {
      accepted = { sentences: top.sentences, thing, attempt };
      break;
    }
  }
  if (!accepted) throw new NoUsableStoryError("no_story_made_sense");
  const { sentences, thing, attempt } = accepted;

  const title = [thing && hero && !thing.includes(hero) ? `${hero} ${thing}` : "", thing, hero, wordsOf(sentences[0])[0]]
    .find((t) => !!t && readsAll(t))!;
  const story: Story = { title, sentences, questions: questionsFrom(sentences) };
  return {
    story,
    check: checker.checkStory([story.title, ...story.sentences], learned),
    questionsCheck: checker.checkStory(story.questions, learned),
    readable: true,
    tooManySwaps: false,
    rounds: attempt,
    usedWordBankFill: false,
    swapped: [],
    history: [{ round: attempt, readable: true, score: 1, badWords: [] }],
    provider: adapter.name,
  };
}
