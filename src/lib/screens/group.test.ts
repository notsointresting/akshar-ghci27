import { describe, expect, it } from "vitest";
import { answerFor, answerProgress, childCodes, groupStories, learnedLetters } from "./group";

describe("reading groups", () => {
  it("shows dependent signs and vattulu separately from base letters", () => {
    const group = {
      id: "B", te: "గుంపు బి", en: "Group B",
      vowels: "అఆ", consonants: "కమ", signs: "ాి", marks: "ం", vattulu: "మ",
    };
    expect(learnedLetters(group)).toEqual(["అ", "ఆ", "క", "మ", "◌ా", "◌ి", "◌ం", "◌్మ"]);
  });

  it("starts with the first child in the story's group", () => {
    const children = [
      { code: "C01", groupId: "A" },
      { code: "C04", groupId: "B" },
      { code: "C05", groupId: "B" },
    ];
    expect(childCodes("B", children)).toEqual(["C04", "C05"]);
    expect(childCodes("C", children)).toEqual([]);
  });

  const saved = { sentences: [], questions: [], approvedAt: 1 };
  const first = { ...saved, id: "kamala-aavu", title: "కమల ఆవు", groupId: "A" };
  const second = { ...saved, id: "meena-aavu", title: "మీన ఆవు", groupId: "A" };
  const legacy = { ...saved, id: "ravi-dabba", title: "రవి డబ్బా" };
  const samples = [{ id: legacy.id, groupId: "B" }];

  it("lists approved stories only and recovers the group of older copies", () => {
    expect(groupStories("B", [], samples)).toEqual({ stories: [], selected: undefined });
    expect(groupStories("B", [first, legacy], samples)).toEqual({ stories: [legacy], selected: legacy });
  });

  it("honours the chosen title only within the group, otherwise using the first approved story", () => {
    const approved = [first, legacy, second];
    expect(groupStories("A", approved, samples, second.id).selected).toBe(second);
    expect(groupStories("A", approved, samples, legacy.id)).toEqual({ stories: [first, second], selected: first });
  });

  it("keeps unmarked, partly and not yet distinct across children and questions", () => {
    const mark = { storyId: first.id, synced: 0, qIndex: 0 } as const;
    const marks = [
      { ...mark, childCode: "C01", result: "partly" as const },
      { ...mark, childCode: "C02", result: "notyet" as const },
    ];
    expect(answerFor(marks, "C01", 0)).toBe("partly");
    expect(answerFor(marks, "C02", 0)).toBe("notyet");
    expect(answerFor(marks, "C01", 1)).toBeUndefined();
  });
});

describe("answerProgress", () => {
  it("counts unique marked questions within the selected codes and excludes stale marks", () => {
    const mark = { storyId: "story", synced: 0, qIndex: 0, result: "notyet" } as const;
    expect(answerProgress([
      { ...mark, childCode: "C01" },
      { ...mark, childCode: "C01", result: "right" },
      { ...mark, childCode: "C02", qIndex: 1 },
      { ...mark, childCode: "C03" },
      { ...mark, childCode: "C01", qIndex: 3 },
    ], ["C01", "C02"], 3)).toEqual({ marked: 2, total: 6 });
  });

  it("handles no marks, no codes and no questions", () => {
    expect(answerProgress([], ["C01"], 3)).toEqual({ marked: 0, total: 3 });
    expect(answerProgress([], [], 3)).toEqual({ marked: 0, total: 0 });
    expect(answerProgress([], ["C01"], 0)).toEqual({ marked: 0, total: 0 });
  });
});
