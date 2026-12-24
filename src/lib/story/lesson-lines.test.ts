import { describe, expect, it } from "vitest";
import * as engine from "../engine";
import { mockAdapter } from "./adapters";
import { writeLessonLines, type Lesson } from "./lesson-lines";

const upTo = (step: number) =>
  engine.apTextbookOrder.steps.filter((s) => s.step <= step).flatMap((s) => s.parts);
const groups = [{ id: "yellow", learnedParts: upTo(9) }, { id: "green", learnedParts: upTo(19) }];
const lesson: Lesson = {
  title: "Test", parts: ["one", "two", "three", "four", "five"],
  words: [["పులి", "tiger"], ["లబ లబ", "wailing"], ["గొర్రె", "sheep"]],
};
const five = (lines: string[]) => JSON.stringify({ parts: Array(5).fill(lines) });
const sounds = five(["పులి!", "దడ దడ!", "లబ లబ!", "గబ గబ!"]);
const lines = five(["గొర్రె పోయింది", "పులి పోయింది", "పులి", "వాన పడింది", "ఆవు పోయింది"]);
const picks = (n: unknown) => JSON.stringify({ picks: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, n])) });

describe("lines for a textbook lesson", () => {
  it("gives each group only lines it can read, best first, and reports the refused ones", async () => {
    const result = await writeLessonLines(mockAdapter([sounds, lines, picks([2, 1])]), engine, lesson, groups);
    for (const part of result.parts) expect(part).toEqual([["లబ లబ!", "దడ దడ!"], ["వాన పడింది.", "పులి పోయింది."]]);
    expect(result.refused).toEqual([["పులి!"], ["గొర్రె పోయింది."]]);
  });
  it("tells the model only the lesson words the group can read", async () => {
    const adapter = mockAdapter([sounds, lines, picks([1])]);
    await writeLessonLines(adapter, engine, lesson, groups);
    expect(adapter.calls[0].user).toContain("Lesson words: లబ లబ (wailing)\n");
    expect(adapter.calls[1].user).toContain("Lesson words: పులి (tiger), లబ లబ (wailing)\n");
  });
  it("asks once more when a part has too few readable lines, naming the words to avoid", async () => {
    const adapter = mockAdapter([five(["గొర్రె పోయింది", "వాన పడింది"]), lines, picks([2])]);
    const result = await writeLessonLines(adapter, engine, lesson, [groups[1]]);
    expect(adapter.calls[1].user).toContain("do not use them: గొర్రె");
    expect(result.parts[0]).toEqual([["పులి పోయింది."]]);
  });
  it("leaves a slot empty when no line is right, and ignores numbers that are not on the list", async () => {
    const empty = await writeLessonLines(mockAdapter([sounds, lines, picks([])]), engine, lesson, groups);
    expect(empty.parts.flat(2)).toEqual([]);
    const odd = await writeLessonLines(mockAdapter([sounds, lines, picks([9, 1, 1])]), engine, lesson, groups);
    expect(odd.parts[0]).toEqual([["దడ దడ!"], ["పులి పోయింది."]]);
  });
  it("asks again only for the parts where no line was right", async () => {
    const some = JSON.stringify({ picks: { 1: [1], 2: [], 3: [1], 4: [1], 5: [1] } });
    const adapter = mockAdapter([lines, some, five(["వాన పడింది", "ఆవు వచ్చింది", "పులి పోయింది", "పులి దూకింది"]), picks([1])]);
    const result = await writeLessonLines(adapter, engine, lesson, [groups[1]]);
    expect(adapter.calls[2].user).toContain("Write only for parts 2 and");
    expect(adapter.calls[3].user).toContain("Slot 1 (group 1, part 2)");
    expect(adapter.calls[3].user).not.toContain("Slot 2");
    expect(result.parts.map((p) => p[0].length)).toEqual([1, 1, 1, 1, 1]);
  });
  it("keeps the lines it has when the second try fails", async () => {
    const mock = mockAdapter([lines, JSON.stringify({ picks: { 1: [1] } })]);
    let calls = 0;
    const adapter = { ...mock, complete: (p: Parameters<typeof mock.complete>[0]) => (++calls > 2 ? Promise.reject(new Error("busy")) : mock.complete(p)) };
    const result = await writeLessonLines(adapter, engine, lesson, [groups[1]]);
    expect(result.parts.map((p) => p[0].length)).toEqual([1, 0, 0, 0, 0]);
  });
  it("drops the quote marks around something called out", async () => {
    const result = await writeLessonLines(mockAdapter([five(['"పులి! పులి!"', "వాన పడింది", "ఆవు పోయింది"]), picks([1])]), engine, lesson, [groups[1]]);
    expect(result.parts[0]).toEqual([["పులి! పులి!"]]);
  });
  it("survives a group whose replies are broken", async () => {
    const result = await writeLessonLines(mockAdapter(["sorry", "sorry", picks([1])]), engine, lesson, [groups[0]]);
    expect(result.parts).toEqual(Array(5).fill([[]]));
  });
});
