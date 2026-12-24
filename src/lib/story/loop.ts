import type { PartKey } from "../engine/types";
import { fillFromWordBank } from "./fill";
import { parseStory, StoryParseError } from "./parse";
import { buildPrompt, describeProblems } from "./prompt";
import type { Checker, LoopResult, LoopRound, ModelAdapter, Story, StoryRequest } from "./types";

export class NoUsableStoryError extends Error {}

/** Above this share of swapped words the fill reads as word salad, so the story is rejected. */
export const MAX_SWAP_SHARE = 0.15;

export interface LoopOptions {
  adapter: ModelAdapter;
  checker: Checker;
  /** Model rounds before word-bank fill. Plan says 3. */
  maxRounds?: number;
}

/** Everything a child reads: title and sentences. Questions are checked on their own. */
const readText = (s: Story) => [s.title, ...s.sentences];

/**
 * Generate, check, repair. Up to maxRounds model calls. Each failed round sends the exact
 * bad words and missing parts back. If every round fails, the best attempt gets its bad
 * words swapped for word-bank words. Throws only if nothing parseable came back or the
 * bank cannot fill the gap.
 */
export async function generateChecked(req: StoryRequest, opts: LoopOptions): Promise<LoopResult> {
  const { adapter, checker, maxRounds = 3 } = opts;
  const learned: ReadonlySet<PartKey> = new Set(req.learnedParts);
  // Heart words are allowed whole, so treat them as readable.
  const heart = new Set(req.heartWords ?? []);
  const readable = (words: ReturnType<Checker["checkWord"]>[]) =>
    words.filter((w) => !w.ok && !heart.has(w.word));

  const history: LoopRound[] = [];
  let notes: string | undefined;
  let best: { story: Story; bad: number } | undefined;

  for (let round = 1; round <= maxRounds; round++) {
    let story: Story;
    try {
      story = parseStory(await adapter.complete(buildPrompt({ ...req, repairNotes: notes })));
    } catch (e) {
      if (!(e instanceof StoryParseError) && !(e instanceof SyntaxError)) {
        if (!best) throw e;
        // A repair call can fail after a usable draft was received (e.g. rate limit).
        // Preserve it for the checked word-bank fallback rather than losing the draft.
        history.push({ round, readable: false, score: 0, badWords: [], error: "provider_failed" });
        break;
      }
      history.push({ round, readable: false, score: 0, badWords: [], error: e.message });
      notes = `${notes ?? ""} The reply format was wrong (${e.message}). Return the JSON exactly.`.trim();
      continue;
    }
    const check = checker.checkStory(readText(story), learned);
    const qCheck = checker.checkStory(story.questions, learned);
    const bad = [...readable(check.words), ...readable(qCheck.words)];
    history.push({
      round,
      readable: bad.length === 0,
      score: check.score,
      badWords: bad.map((w) => w.word),
    });
    if (!best || bad.length < best.bad) best = { story, bad: bad.length };
    if (bad.length === 0) return finish(story, round, false, [], history, adapter, checker, learned, heart);
    notes = describeProblems(bad);
  }

  if (!best) throw new NoUsableStoryError("model_returned_nothing_usable");
  const filled = fillFromWordBank(best.story, [...req.wordBank, ...(req.heartWords ?? [])], learned, checker, heart);
  return finish(filled.story, history.length, true, filled.swapped, history, adapter, checker, learned, heart);
}

function finish(
  story: Story,
  rounds: number,
  usedWordBankFill: boolean,
  swapped: { from: string; to: string }[],
  history: LoopRound[],
  adapter: ModelAdapter,
  checker: Checker,
  learned: ReadonlySet<PartKey>,
  heart: ReadonlySet<string>,
): LoopResult {
  const check = checker.checkStory(readText(story), learned);
  const questionsCheck = checker.checkStory(story.questions, learned);
  const words = check.words.length + questionsCheck.words.length;
  const tooManySwaps = swapped.length > words * MAX_SWAP_SHARE;
  return {
    story,
    check,
    questionsCheck,
    tooManySwaps,
    readable: !tooManySwaps && [story.title, ...story.sentences, ...story.questions].every((line) => {
      const words = checker.checkStory([line], learned).words;
      return words.length > 0 && words.every((w) => w.ok || heart.has(w.word));
    }),
    rounds,
    usedWordBankFill,
    swapped,
    history,
    provider: adapter.name,
  };
}
