import type { Mark, SavedStory } from "../offline/db";
import type { CHILDREN, DraftStory, Group } from "../sample/data";

export function learnedLetters(group: Group): string[] {
  return [
    ...group.vowels,
    ...group.consonants,
    ...Array.from(group.signs + group.marks, (sign) => `◌${sign}`),
    ...Array.from(group.vattulu, (letter) => `◌్${letter}`),
  ];
}

export function childCodes(groupId: string, children: typeof CHILDREN) {
  return children.filter((child) => child.groupId === groupId).map((child) => child.code);
}

/** Match loadStory's group fallback for older saved copies. Keep approval order. */
export function groupStories(
  groupId: string,
  approved: SavedStory[],
  samples: Pick<DraftStory, "id" | "groupId">[],
  selectedId?: string,
) {
  const stories = approved.filter((story) => {
    const owner = story.groupId ?? samples.find((s) => s.id === story.id)?.groupId ?? "A";
    return owner === groupId;
  });
  return { stories, selected: stories.find((s) => s.id === selectedId) ?? stories[0] };
}

export function answerFor(marks: Mark[], code: string, qIndex: number) {
  return marks.find((m) => m.childCode === code && m.qIndex === qIndex)?.result;
}

/** Counts saved responses for the selected questions and codes, not score or mastery. */
export function answerProgress(marks: Mark[], codes: readonly string[], questionCount: number) {
  const eligible = new Set(codes);
  const keys = new Set(marks.filter((m) => eligible.has(m.childCode) &&
    Number.isInteger(m.qIndex) && m.qIndex >= 0 && m.qIndex < questionCount)
    .map((m) => `${m.childCode}:${m.qIndex}`));
  return { marked: keys.size, total: eligible.size * questionCount };
}
