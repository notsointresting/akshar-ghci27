import { describe, expect, it } from "vitest";
import { checkStory } from "../engine";
import { T } from "../i18n";
import { getGroup, learnedKeys, SAMPLE_STORIES, THEMES, GROUPS } from "../sample/data";
import { demoClass } from "../supabase/classroom";
import { demoPreview, missingDemoStories } from "./demo";

describe("Class 1 demonstration", () => {
  it("seeds six unique code names in two groups and no personal fields", () => {
    expect(demoClass.grade).toBe(1);
    expect(demoClass.groups.map((g) => g.id)).toEqual(["A", "B"]);
    expect(demoClass.children.map((child) => child.code)).toEqual(["C01", "C02", "C03", "C04", "C05", "C06"]);
    for (const child of demoClass.children) {
      expect(Object.keys(child).sort()).toEqual(["code", "groupId"]);
      expect(demoClass.groups.some((g) => g.id === child.groupId)).toBe(true);
    }
  });

  it("preserves existing work and never seeds the intentional failure", () => {
    const ids = missingDemoStories([]).map((s) => s.id);
    expect(ids).toEqual(["kamala-aavu", "ravi-dabba"]);
    expect(missingDemoStories([ids[0]])).toEqual([SAMPLE_STORIES[2]]);
    expect(missingDemoStories(ids)).toEqual([]);
    expect(demoPreview("missing", false)).toBeUndefined();
  });

  it.each(SAMPLE_STORIES)("checks every word in the $id reader, including title and questions", ({ id }) => {
    const story = demoPreview(id, false)!;
    const parts = learnedKeys(getGroup(story.groupId));
    for (const line of [story.title, ...story.sentences, ...story.questions]) {
      expect(line).toBe(line.normalize("NFC"));
      expect(checkStory([line], parts).readable).toBe(true);
    }
  });

  it("keeps the red-to-green example available to the teacher", () => {
    const draft = demoPreview("meena-aavu", true)!;
    const learned = learnedKeys(getGroup(draft.groupId));
    expect(checkStory(draft.sentences, learned).readable).toBe(false);
    expect(demoPreview(draft.id, false)?.sentences).toEqual(draft.repaired?.sentences);
  });

  it("keeps UI, theme and group labels in Telugu NFC with an English gloss", () => {
    for (const { te, en } of [...Object.values(T), ...THEMES, ...GROUPS]) {
      expect(te).toBe(te.normalize("NFC"));
      expect(te).toMatch(/[\u0c05-\u0c39]/u);
      expect(en.trim()).not.toBe("");
    }
  });
});
