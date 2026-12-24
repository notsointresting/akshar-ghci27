import { describe, expect, it } from "vitest";
import { checkStory } from "./check";
import { learnedAtStep } from "./order";
import { researchOrder, seedWordBank } from "./presets";
import { describePart, repairNotes, repairWithWordBank, suggestReplacements } from "./repair";

const step1 = learnedAtStep(researchOrder, 1);

describe("repairNotes", () => {
  it("names each failing word and missing part", () => {
    const check = checkStory(["కమల రాము"], step1);
    const notes = repairNotes(check);
    expect(notes).toContain('"రాము"');
    expect(notes).toContain("the vowel sign ా");
    expect(notes).toContain("the vowel sign ు");
    expect(notes).not.toContain("కమల");
  });
  it("names unknown characters", () => {
    expect(repairNotes(checkStory(["కమల cat"], step1))).toContain('"c" is not allowed');
  });
  it("mentions the heart-word cap", () => {
    const l = new Set(["C:క"]);
    const check = checkStory(["క ఇది ఉంది"], l, { heartWords: new Set(["ఇది", "ఉంది"]) });
    expect(repairNotes(check)).toMatch(/too many approved whole words/);
  });
  it("is empty for a clean story", () => {
    expect(repairNotes(checkStory(["కమల"], step1))).toBe("");
  });
});

describe("describePart", () => {
  it("describes every kind", () => {
    expect(describePart("C:క")).toBe("the letter క");
    expect(describePart("V:అ")).toBe("the vowel అ");
    expect(describePart("S:ా")).toBe("the vowel sign ా");
    expect(describePart("H:మ")).toContain("conjunct");
    expect(describePart("M:ం")).toBe("the mark ం");
  });
});

describe("suggestReplacements", () => {
  it("only suggests words the child can read, never the word itself", () => {
    const s = suggestReplacements("రాము", seedWordBank.words, step1, 10);
    expect(s.length).toBeGreaterThan(0);
    for (const e of s) {
      expect(checkStory([e.text], step1).readable).toBe(true);
      expect(e.text).not.toBe("రాము");
    }
  });
  it("ranks the closest shape first", () => {
    const bank = [{ text: "పడవ" }, { text: "తల" }, { text: "కమల" }];
    expect(suggestReplacements("కమలా", bank, step1, 1)[0].text).toBe("కమల");
  });
  it("returns nothing when nothing is readable", () => {
    expect(suggestReplacements("రాము", seedWordBank.words, new Set(), 5)).toEqual([]);
  });
});

describe("repairWithWordBank", () => {
  it("swaps failing words, keeps punctuation, and the result passes", () => {
    const sentences = ["కమల రాము, కమల.", "పడవ బస్సు!"];
    const check = checkStory(sentences, step1);
    expect(check.readable).toBe(false);
    const r = repairWithWordBank(sentences, step1, seedWordBank.words, check);
    expect(r.unresolved).toEqual([]);
    expect(r.replaced.map((x) => x.from).sort()).toEqual(["బస్సు", "రాము"].sort());
    expect(r.sentences[0]).toMatch(/^కమల \S+, కమల\.$/u);
    expect(r.sentences[1].endsWith("!")).toBe(true);
    expect(checkStory(r.sentences, step1).readable).toBe(true);
  });
  it("reports words it cannot replace", () => {
    const check = checkStory(["రాము"], new Set());
    const r = repairWithWordBank(["రాము"], new Set(), seedWordBank.words, check);
    expect(r.unresolved).toEqual(["రాము"]);
    expect(r.sentences).toEqual(["రాము"]);
  });
  it("leaves a clean story alone", () => {
    const check = checkStory(["కమల"], step1);
    expect(repairWithWordBank(["కమల"], step1, seedWordBank.words, check)).toEqual({
      sentences: ["కమల"],
      replaced: [],
      unresolved: [],
    });
  });
});
