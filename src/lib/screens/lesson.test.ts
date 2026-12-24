import { describe, expect, it } from "vitest";
import { draftLines, getLesson, LESSON_GROUPS, LESSONS, lessonLine, lineProblem, validLines, withLine } from "./lesson";

const [yellow, blue, green] = LESSON_GROUPS;

describe("textbook lessons", () => {
  it("offers only lines each group can read", () => {
    for (const lesson of LESSONS) {
      expect(lesson.parts).toHaveLength(5);
      for (const part of lesson.parts)
        part.lines.forEach((lines, g) => lines.forEach((line) => expect([line, lineProblem(line, LESSON_GROUPS[g])]).toEqual([line, null])));
      expect(validLines(lesson, draftLines(lesson))).toBe(true);
    }
  });
  it("says which letters stop a line", () => {
    expect(lineProblem("పులి!", yellow)).toEqual({ reason: "letters", letters: ["◌ు", "◌ి"] });
    expect(lineProblem("పులి!", blue)).toBeNull();
    expect(lineProblem("  ", green)?.reason).toBe("empty");
    expect(lineProblem("పులి పులి పులి పులి పులి పులి", green)?.reason).toBe("long");
    expect(lineProblem("tiger", green)?.reason).toBe("letters");
  });
  it("changes one line and refuses a saved copy that no longer fits", () => {
    const lesson = getLesson("class2-18")!;
    const lines = withLine(draftLines(lesson), 1, 0, "దడ దడ!");
    expect(lines[1][0]).toBe("దడ దడ!");
    expect(lines[0]).toEqual(draftLines(lesson)[0]);
    expect(validLines(lesson, lines)).toBe(true);
    expect(validLines(lesson, withLine(lines, 1, 0, "పులి!"))).toBe(false);
    expect(validLines(lesson, lines.slice(1))).toBe(false);
    expect(validLines(lesson, undefined)).toBe(false);
  });
  it("lets the voice say only one short Telugu line", () => {
    expect(lessonLine("నాయనా! పులి! పులి!")).toBe(true);
    for (const bad of ["", "hello", "పులి <b>", "పులి ".repeat(6), "ప".repeat(90)]) expect(lessonLine(bad)).toBe(false);
  });
});
