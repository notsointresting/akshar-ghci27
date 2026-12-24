import type { LastRead, Mark } from "../offline/db";
import type { CHILDREN, Group } from "../sample/data";

type Child = (typeof CHILDREN)[number] & { lastReadId?: string };

export function withLastReads(children: typeof CHILDREN, history: LastRead[]): Child[] {
  const byCode = new Map(history.map((r) => [r.childCode, r.storyId]));
  return children.map((child) => ({ ...child, lastReadId: byCode.get(child.code) }));
}

type Story = { id: string; title: string };
type QuestionMark = Pick<Mark, "childCode" | "storyId" | "qIndex" | "result">;
export type MarkCounts = Record<Mark["result"], number>;

/** Query each story once, preferring the approved title over its sample. */
export function storyTitles(samples: Story[], approved: Story[]) {
  return new Map([...samples, ...approved].map((story) => [story.id, story.title]));
}

export function groupProgress(
  groups: Pick<Group, "id" | "te" | "en">[],
  children: Child[],
  titles: Map<string, string>,
  marks: QuestionMark[],
) {
  function summarize(child: Child) {
    const byStory = new Map<string, Map<number, Mark["result"]>>();
    for (const mark of marks) {
      if (mark.childCode !== child.code) continue;
      const answers = byStory.get(mark.storyId) ?? new Map<number, Mark["result"]>();
      answers.set(mark.qIndex, mark.result);
      byStory.set(mark.storyId, answers);
    }

    const totals = { right: 0, partly: 0, notyet: 0 };
    const stories = Array.from(byStory, ([id, answers]) => {
      const counts = { right: 0, partly: 0, notyet: 0 };
      for (const result of answers.values()) {
        counts[result]++;
        totals[result]++;
      }
      return { id, title: titles.get(id) ?? id, counts };
    });
    return {
      code: child.code,
      lastRead: child.lastReadId ? titles.get(child.lastReadId) : undefined,
      stories,
      counts: totals,
    };
  }

  return groups.map((group) => ({
    group,
    children: children.filter((child) => child.groupId === group.id).map(summarize),
  }));
}
