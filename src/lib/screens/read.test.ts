import { describe, expect, it } from "vitest";
import { SAMPLE_STORIES } from "../sample/data";
import { completedRead, playbackRate, readingPage, wordLetters } from "./read";

describe("readingPage", () => {
  const lines = ["కమల ఆవును చూసింది.", "ఆవు నీరు తాగింది.", "కమలకు పాలు కావాలి."];

  it("starts with only the first sentence and no previous page", () => {
    expect(readingPage(lines, 0)).toEqual({ sentence: lines[0], previous: null, next: 1 });
  });

  it("can move both ways without landing on a blank line", () => {
    expect(readingPage([lines[0], "  ", lines[1], "", lines[2]], 1)).toEqual({
      sentence: lines[1], previous: 0, next: 2,
    });
  });

  it("stops at the last sentence, even if a saved story gets shorter", () => {
    expect(readingPage(lines, 2)).toEqual({ sentence: lines[2], previous: 1, next: null });
    expect(readingPage(lines, 4)).toEqual(readingPage(lines, 2));
  });

  it("disables both directions for a one-sentence story", () => {
    expect(readingPage([lines[0]], 0)).toEqual({ sentence: lines[0], previous: null, next: null });
  });

  it("has no page for empty input", () => {
    expect(readingPage([], 0)).toBeNull();
    expect(readingPage([" ", ""], 0)).toBeNull();
  });
});

describe("completedRead", () => {
  const story = { ...SAMPLE_STORIES[1], approved: true };
  const last = story.sentences.length - 1;

  it("attributes the last page to the chosen code only", () => {
    expect(completedRead(story, "C02", 0)).toBeUndefined();
    expect(completedRead(story, "C02", last)).toEqual({ childCode: "C02", storyId: story.id });
  });

  it("ignores previews, unassigned group reads, invalid codes and different groups", () => {
    expect(completedRead({ ...story, approved: false }, "C01", last)).toBeUndefined();
    for (const code of ["", "C00", "C04", "C01 C02"])
      expect(completedRead(story, code, last)).toBeUndefined();
  });

  it("handles blank lines, a single sentence and empty stories", () => {
    expect(completedRead({ ...story, sentences: [" ", story.sentences[0], ""] }, "C01", 0))
      .toEqual({ childCode: "C01", storyId: story.id });
    expect(completedRead({ ...story, sentences: [] }, "C01", 0)).toBeUndefined();
  });
});

describe("tap to see the letters", () => {
  it("keeps a conjunct and its vowel sign together, without the full stop", () => {
    expect(wordLetters("డబ్బా.")).toEqual([
      { text: "డ", letters: ["డ"] },
      { text: "బ్బా", letters: ["బ", "◌్బ", "◌ా"] },
    ]);
  });

  it("keeps marks with the vowel and shows the other letters in reading order", () => {
    expect(wordLetters("ఇంటికి").map((a) => a.text)).toEqual(["ఇం", "టి", "కి"]);
    expect(wordLetters("ఇంటికి")[0].letters).toEqual(["ఇ", "◌ం"]);
    expect(wordLetters("ఆవు")[1].letters).toEqual(["వ", "◌ు"]);
  });

  it("does not show an incomplete letter breakdown for invalid input", () => {
    expect(wordLetters("...")).toEqual([]);
    expect(wordLetters("కమల3")).toEqual([]);
  });
});

it("uses three-quarter speed only while Slow is on", () => {
  expect(playbackRate(true)).toBe(0.75);
  expect(playbackRate(false)).toBe(1);
});
