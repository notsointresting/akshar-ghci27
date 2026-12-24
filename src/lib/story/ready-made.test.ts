import { describe, expect, it } from "vitest";
import { checkStory, checkWord } from "../engine";
import { GROUPS, learnedKeys, THEMES } from "../sample/data";
import stories from "../../../data/stories/ready-made.json";
import { readyMadeStory } from "./ready-made";

const checker = { checkStory, checkWord };
const request = (parts: string[], theme = "home") => ({ learnedParts: parts, wordBank: [], theme });

describe("ready-made stories", () => {
  it.each(GROUPS)("has at least five for group $id", (group) => {
    const learned = learnedKeys(group);
    const fits = stories.filter((s) => checkStory([s.title, ...s.sentences, ...s.questions], learned).readable);
    expect(fits.length).toBeGreaterThanOrEqual(5);
  });
  it("keeps every story complete", () => {
    for (const s of stories) {
      expect(s.sentences.length).toBeGreaterThanOrEqual(5);
      expect(s.sentences.length).toBeLessThanOrEqual(8);
      expect(s.questions).toHaveLength(3);
      expect(THEMES.map((t) => t.id)).toContain(s.theme);
    }
  });
  it("puts the chosen theme first and never offers unreadable words", () => {
    const parts = [...learnedKeys(GROUPS[0])];
    const found = readyMadeStory(request(parts, "animals"), checker, () => 0)!;
    expect(found.story.title).toBe("దూడకు నీరు");
    expect(found.check.readable).toBe(true);
  });
  it("can give a different story on another try", () => {
    const parts = [...learnedKeys(GROUPS[0])];
    const titles = [0, 0.3, 0.6, 0.9].map((r) => readyMadeStory(request(parts), checker, () => r)!.story.title);
    expect(new Set(titles).size).toBe(4);
  });
  it("offers nothing when the letters do not cover any story", () => {
    expect(readyMadeStory(request(["C:క", "V:అ"]), checker)).toBeUndefined();
  });
});
