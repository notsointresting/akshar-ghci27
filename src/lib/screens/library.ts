import type { SavedStory } from "../offline/db";
import { getGroup, getSample, THEMES } from "../sample/data";

/** Keep older locally stored stories compatible with the original group and theme. */
export const storyGroup = (story: SavedStory) => story.groupId ?? getSample(story.id)?.groupId ?? "A";
export const storyTheme = (story: SavedStory) => story.theme ?? getSample(story.id)?.theme ?? "";

export function filterStories(stories: SavedStory[], group: string, query: string) {
  const needle = query.trim().normalize("NFC").toLowerCase();
  return stories.filter((story) => {
    const groupId = storyGroup(story);
    if (group !== "all" && groupId !== group) return false;
    const theme = THEMES.find((t) => t.id === storyTheme(story));
    return [story.title, getGroup(groupId).te, getGroup(groupId).en, theme?.te, theme?.en]
      .some((s) => s?.normalize("NFC").toLowerCase().includes(needle));
  });
}
