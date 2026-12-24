import { describe, expect, it } from "vitest";
import { checkWord, partsOf } from "../engine";
import { GROUPS, SAMPLE_STORIES, learnedKeys } from "../sample/data";
import { buildPrompt } from "../story/prompt";
import { checkTotals, checkWords, partLabel, practiceFor, readingProfile } from "./assessment";
import { storyRequest } from "./make";

const story = { ...SAMPLE_STORIES[1], sentences: ["కమల ఆవు.", "కమల"] };
const profile = readingProfile(story, "C01", ["right", "right", "notyet"], 10)!;

describe("reading checks", () => {
  it("records repeated words separately without punctuation and counts every tap", () => {
    expect(checkWords(story.sentences)).toEqual(["కమల", "ఆవు", "కమల"]);
    expect(checkTotals(profile.marks)).toEqual({ right: 2, notyet: 1 });
    expect(profile.practiceParts).toEqual(["C:క", "C:మ", "C:ల"]);
  });

  it("never saves partial scores or a child outside this group", () => {
    expect(readingProfile(story, "C02", ["right"], 1)).toBeUndefined();
    expect(readingProfile(story, "C04", profile.marks, 1)).toBeUndefined();
    expect(readingProfile({ ...story, sentences: [] }, "C01", [], 1)).toBeUndefined();
  });

  it("deduplicates signs and vattulu, keeps only learned parts and respects teacher corrections", () => {
    const words = { ...SAMPLE_STORIES[2], sentences: ["డబ్బా డబ్బా."] };
    const marks = ["notyet", "notyet"] as const;
    const check = readingProfile(words, "C04", [...marks], 12, ["C:డ"])!;
    expect(check.practiceParts).toEqual(["C:బ", "H:బ", "S:ా"]);
    expect(check.practiceParts.map(partLabel)).toEqual(["బ", "◌్బ", "◌ా"]);
    const basic = readingProfile({ ...words, groupId: "A" }, "C02", [...marks], 12)!;
    expect(basic.practiceParts).toEqual(["C:డ", "S:ా"]);
  });

  it("defaults to the newest check in the group and lets the teacher choose another child or none", () => {
    const cleared = readingProfile(story, "C02", ["right", "right", "right"], 20)!;
    const rows = [cleared, profile];
    expect(practiceFor(rows, "A")?.practiceParts).toEqual([]);
    expect(practiceFor(rows, "B")).toBeUndefined();
    expect(practiceFor(rows, "A", "")).toBeUndefined();
    expect(practiceFor(rows, "A", "C01")).toEqual(profile);
  });

  it("changes the next letter and word priorities without adding permissions or personal data", () => {
    const req = storyRequest(GROUPS[0], "animals", [...profile.practiceParts, "H:బ", "C:క"]);
    expect(req.practiceParts).toEqual(profile.practiceParts);
    expect(req.learnedParts.slice(0, 3)).toEqual(profile.practiceParts);
    expect(new Set(req.learnedParts)).toEqual(learnedKeys(GROUPS[0]));
    expect(req.learnedParts).not.toEqual(storyRequest(GROUPS[0], "animals").learnedParts);
    expect(req.wordBank.every((word) => checkWord(word, learnedKeys(GROUPS[0])).ok)).toBe(true);
    expect(partsOf(req.wordBank[0]).parts.some((p) => profile.practiceParts.includes(p))).toBe(true);
    expect(buildPrompt(req).user).toContain("extra practice");
    expect(JSON.stringify(req)).not.toMatch(/C01|marks|kamala-aavu/);
    expect(buildPrompt(storyRequest(GROUPS[0], "animals", ["H:బ"])).user).not.toContain("extra practice");
  });
});
