import { describe, expect, it } from "vitest";
import { checkStory, checkWord, partsOf } from "./akshara";

const learned = new Set(["C:క", "C:మ", "V:అ", "S:ా", "S:ి"]);

describe("akshara engine", () => {
  it("splits a word into parts", () => {
    expect(partsOf("కమ").parts).toEqual(["C:క", "C:మ"]);
  });
  it("accepts a word made only of learned parts", () => {
    expect(checkWord("కామ", learned).ok).toBe(true);
  });
  it("names the missing part", () => {
    expect(checkWord("కీ", learned).missing).toEqual(["S:ీ"]);
  });
  it("rejects a vattu the child has not learned", () => {
    expect(checkWord("క్మ", learned).missing).toContain("H:మ");
  });
  it("rejects unknown characters", () => {
    expect(checkWord("కa", learned).ok).toBe(false);
  });
  it("scores a story", () => {
    const r = checkStory(["కామ కీ"], learned);
    expect(r.readable).toBe(false);
    expect(r.score).toBe(0.5);
  });
});
