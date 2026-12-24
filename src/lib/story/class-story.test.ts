import { describe, expect, it } from "vitest";
import * as engine from "../engine";
import { mockAdapter } from "./adapters";
import { parseTeacherStory, writeClassStory } from "./class-story";

const upTo = (step: number) =>
  engine.apTextbookOrder.steps.filter((s) => s.step <= step).flatMap((s) => s.parts);
const groups = [{ id: "A", learnedParts: upTo(8) }, { id: "B", learnedParts: upTo(14) }];
const teacher = JSON.stringify({
  title: "పడవ", moral: "ప్రయత్నం మంచిది.",
  parts: ["పెద్ద వాన కురిసింది.", "రాము పడవ చేశాడు.", "రాయి అడ్డు వచ్చింది.", "రాము రాయిని తీశాడు.", "పడవ కదిలింది."],
});
const lines = (line: string[]) => JSON.stringify({ parts: Array.from({ length: 5 }, () => line) });
const picks = (n: number) => JSON.stringify({ picks: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, n])) });

describe("class stories", () => {
  it("drops lines a group cannot read before the model picks", async () => {
    const adapter = mockAdapter([teacher, lines(["పడవ కదిలింది", "లత", "పడవ"]), lines(["పడవ", "లత", "పడవ కదిలింది"]), picks(1)]);
    const story = await writeClassStory(adapter, engine, "వాన", groups);
    expect(story.parts).toHaveLength(5);
    for (const part of story.parts) expect(part.lines).toEqual(["పడవ.", "పడవ కదిలింది."]);
    expect(adapter.calls).toHaveLength(4);
  });
  it("leaves a gap instead of showing a line that does not fit", async () => {
    const adapter = mockAdapter([teacher, lines(["పడవ"]), lines(["పడవ"]), picks(0)]);
    const story = await writeClassStory(adapter, engine, "వాన", groups);
    expect(story.parts.every((p) => p.lines.every((l) => l === null))).toBe(true);
  });
  it("keeps the other group when one group's reply is broken", async () => {
    const adapter = mockAdapter([teacher, "sorry", lines(["పడవ"]), picks(1)]);
    const story = await writeClassStory(adapter, engine, "వాన", groups);
    expect(story.parts[0].lines).toEqual([null, "పడవ."]);
  });
  it("offers the story's own events to the groups that can read them", async () => {
    const withEvents = JSON.stringify({ ...JSON.parse(teacher), events: Array(5).fill("వాన పడింది") });
    const adapter = mockAdapter([withEvents, lines(["పడవ"]), "sorry", picks(1)]);
    const story = await writeClassStory(adapter, engine, "వాన", groups);
    expect(story.parts[0].lines).toEqual(["పడవ.", "వాన పడింది."]);
  });
  it("asks again when a letter from another script slips in", async () => {
    const adapter = mockAdapter([teacher.replace("పెద్ద", "ఆಟ"), teacher, lines(["పడవ"]), lines(["పడవ"]), picks(1)]);
    expect((await writeClassStory(adapter, engine, "వాన", groups)).parts[0].teacher).toBe("పెద్ద వాన కురిసింది.");
  });
  it("rejects a teacher story without five parts", () => {
    expect(() => parseTeacherStory('{"title":"పడవ","moral":"మంచిది","parts":["వాన"]}')).toThrow();
  });
});
