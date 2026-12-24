import { describe, expect, it } from "vitest";
import { checkStory, checkWord, learnedAtStep, apTextbookOrder, seedWordBank } from "../engine";
import storyWords from "../../../data/wordbank/story-words.json";
import { validateWordBank } from "../engine/wordbank";
import type { WordBank } from "../engine/types";
import { composeStory, questionsFrom } from "./compose";
import type { ModelAdapter } from "./types";

const checker = { checkStory, checkWord };
const request = (step: number) => ({
  learnedParts: [...learnedAtStep(apTextbookOrder, step)],
  wordBank: seedWordBank.words.slice(0, 3).map((w) => w.text),
  theme: "బంతి",
});

/** Answers the three kinds of call the writer makes. */
function fake(breaks: number[] = []): ModelAdapter {
  const parts = [
    ["బాబు బంతి చూశాడు.", "అమ్మ బంతి చూసింది."],
    ["బాబు బంతి ని విసిరాడు."],
    ["బంతి కింద పడింది."],
    ["బాబు బంతి తీశాడు."],
    ["బాబు బంతి ఆడాడు."],
  ];
  return {
    name: "fake",
    async complete({ system }) {
      if (system.includes("proofread")) return '{"bad": [1]}';
      if (system.includes("\"breaks\"")) return JSON.stringify({ breaks, ending: true, grammar: true });
      if (system.includes("Choose exactly one")) return '{"picks": [1,1,1,1,1]}';
      return JSON.stringify({ thing: "బంతి", parts });
    },
  };
}

describe("story words", () => {
  it("is a valid word bank", () => expect(validateWordBank(storyWords as WordBank)).toEqual([]));
});

describe("questionsFrom", () => {
  it("turns past-tense statements into yes/no questions and skips the rest", () => {
    expect(questionsFrom(["బాబు తీశాడు.", "పాపకు సంతోషం.", "అది పడింది.", "వారు వచ్చారు.", "అవి వచ్చాయి."]))
      .toEqual(["బాబు తీశాడా?", "అది పడిందా?", "వారు వచ్చారా?"]);
    expect(questionsFrom(["అవి వచ్చాయి."])).toEqual(["అవి వచ్చాయా?"]);
  });
  it("leaves sentences that end in a noun alone", () => {
    expect(questionsFrom(["అది గది.", "అది నది."])).toEqual([]);
  });
});

describe("composeStory", () => {
  const options = (breaks?: number[]) => ({ adapter: fake(breaks), checker, random: () => 0 });

  it("returns only sentences the group can read, never one with an untaught conjunct", async () => {
    const result = await composeStory(request(18), options());
    expect(result.readable).toBe(true);
    expect(result.story.sentences).toHaveLength(5);
    expect(result.story.sentences.join(" ")).not.toContain("అమ్మ");
    expect(result.story.questions).toHaveLength(3);
    expect(result.story.sentences[1]).toBe("బాబు బంతిని విసిరాడు.");
    const learned = new Set(request(18).learnedParts);
    for (const line of [result.story.title, ...result.story.sentences, ...result.story.questions])
      expect(checkStory([line], learned).readable).toBe(true);
  });

  it("refuses a story that tells one action twice", async () => {
    const good = fake();
    const adapter: ModelAdapter = {
      name: "repeats",
      async complete(prompt) {
        if (!prompt.system.includes("\"thing\"")) return good.complete(prompt);
        const parts = [["బాబు బంతి తీశాడు."], ["బాబు బంతిని తీశాడు."], ["బంతి కింద పడింది."], ["బాబు బంతి చూశాడు."], ["బాబు బంతి ఆడాడు."]];
        return JSON.stringify({ thing: "బంతి", parts });
      },
    };
    await expect(composeStory(request(18), { adapter, checker, random: () => 0 })).rejects.toThrow("no_story_made_sense");
  });

  it("rejects a story where a sentence does not follow", async () => {
    await expect(composeStory(request(18), options([2, 3]))).rejects.toThrow("no_story_made_sense");
  });

  it("does not try when the group knows too few letters for verbs", async () => {
    await expect(composeStory(request(8), options())).rejects.toThrow("too_few_words_for_a_story");
  });
});
