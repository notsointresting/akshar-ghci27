import { describe, expect, it } from "vitest";
import { filterStories, storyGroup, storyTheme } from "./library";
import type { SavedStory } from "../offline/db";

const stories: SavedStory[] = [
  { id: "kamala-aavu", title: "కమల ఆవు", sentences: [], questions: [], approvedAt: 3 },
  { id: "new", title: "రవి", groupId: "B", theme: "home", sentences: [], questions: [], approvedAt: 2 },
];

describe("story library", () => {
  it("retains the original group/theme for legacy stories", () => {
    expect(storyGroup(stories[0])).toBe("A");
    expect(storyTheme(stories[0])).toBe("animals");
  });
  it("filters approved stories by group, title or theme without changing order", () => {
    expect(filterStories(stories, "all", "")).toEqual(stories);
    expect(filterStories(stories, "B", " HOME ")).toEqual([stories[1]]);
    expect(filterStories(stories, "all", "ఆవు")).toEqual([stories[0]]);
    expect(filterStories(stories, "B", "animals")).toEqual([]);
  });
});
