import { checkStory } from "../engine";
import { getGroup, getSample, learnedKeys, SAMPLE_STORIES } from "../sample/data";

/** Keep the intentionally unlearned words in the teacher's repair exercise. */
export function demoPreview(id: string, review: boolean) {
  const sample = getSample(id);
  if (!sample) return;
  if (!review && sample.repaired) return { ...sample, ...sample.repaired };
  return sample;
}

/** Seed only missing, readable stories. The intentional repair example belongs in Review. */
export function missingDemoStories(existing: string[]) {
  const keep = new Set(existing);
  return SAMPLE_STORIES.filter((story) => {
    if (keep.has(story.id) || story.repaired) return false;
    const learned = learnedKeys(getGroup(story.groupId));
    return [story.title, ...story.sentences, ...story.questions].every((line) =>
      checkStory([line], learned).readable);
  });
}
