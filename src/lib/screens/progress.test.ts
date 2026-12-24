import { describe, expect, it } from "vitest";
import { groupProgress, storyTitles, withLastReads } from "./progress";

const groups = [
  { id: "A", te: "గుంపు ఎ", en: "Group A" },
  { id: "B", te: "గుంపు బి", en: "Group B" },
];
const children = [
  { code: "C01", groupId: "A", lastReadId: "kamala-aavu" },
  { code: "C02", groupId: "A" },
  { code: "C04", groupId: "B" },
];
const samples = [
  { id: "kamala-aavu", title: "కమల ఆవు" },
  { id: "meena-aavu", title: "మీన ఆవు" },
];
const titles = storyTitles(samples, []);
const zero = { right: 0, partly: 0, notyet: 0 };

describe("groupProgress", () => {
  it("keeps the roster in group order with zero totals for empty marks", () => {
    const progress = groupProgress(groups, children, titles, []);
    expect(progress.map((g) => g.children.map((c) => c.code))).toEqual([["C01", "C02"], ["C04"]]);
    for (const group of progress) {
      for (const child of group.children) expect(child).toMatchObject({ counts: zero, stories: [] });
    }
  });

  it("counts mixed answers across distinct stories and keeps reading history separate", () => {
    const [group] = groupProgress(groups, children, titles, [
      { childCode: "C01", storyId: "kamala-aavu", qIndex: 0, result: "right" },
      { childCode: "C01", storyId: "kamala-aavu", qIndex: 1, result: "partly" },
      { childCode: "C01", storyId: "meena-aavu", qIndex: 0, result: "notyet" },
      { childCode: "C01", storyId: "meena-aavu", qIndex: 1, result: "right" },
    ]);
    expect(group.children[0]).toEqual({
      code: "C01",
      lastRead: "కమల ఆవు",
      counts: { right: 2, partly: 1, notyet: 1 },
      stories: [
        { ...samples[0], counts: { right: 1, partly: 1, notyet: 0 } },
        { ...samples[1], counts: { right: 1, partly: 0, notyet: 1 } },
      ],
    });
  });

  it("keeps a child with no stories separate from a classmate's marks", () => {
    const [group] = groupProgress(groups, children, titles, [
      { childCode: "C01", storyId: "kamala-aavu", qIndex: 0, result: "right" },
    ]);
    expect(group.children[1]).toEqual({ code: "C02", lastRead: undefined, counts: zero, stories: [] });
  });

  it("counts a corrected answer just once for that child and question", () => {
    const question = { storyId: "kamala-aavu", qIndex: 0 };
    const [group] = groupProgress(groups, children, titles, [
      { ...question, childCode: "C01", result: "notyet" },
      { ...question, childCode: "C02", result: "partly" },
      { ...question, childCode: "C01", result: "right" },
    ]);
    expect(group.children[0].counts).toEqual({ ...zero, right: 1 });
    expect(group.children[1].counts).toEqual({ ...zero, partly: 1 });
  });
});

it("includes approved stories and samples once each, preferring approved titles", () => {
  const approved = [{ id: "kamala-aavu", title: "Updated" }, { id: "new", title: "New" }];
  const catalog = storyTitles(samples, approved);
  expect(catalog.size).toBe(3);
  expect(catalog.get("kamala-aavu")).toBe("Updated");
  expect(catalog.get("new")).toBe("New");
});

it("uses only the latest saved read for each code, independently of marks or demo history", () => {
  const roster = withLastReads(children, [
    { childCode: "C02", storyId: "kamala-aavu" },
    { childCode: "C02", storyId: "meena-aavu" },
    { childCode: "C04", storyId: "missing" },
  ]);
  const [a, b] = groupProgress(groups, roster, titles, []);
  expect(a.children[0].lastRead).toBeUndefined();
  expect(a.children[1]).toMatchObject({ lastRead: samples[1].title, counts: zero });
  expect(b.children[0].lastRead).toBeUndefined();
});
