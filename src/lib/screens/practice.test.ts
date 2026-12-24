import { describe, expect, it } from "vitest";
import { checkWord, segment } from "../engine";
import { getGroup, GROUPS, learnedKeys } from "../sample/data";
import { MAX_LETTERS, missedWords, practiceLetters, sayable } from "./practice";

const all = (g: (typeof GROUPS)[number]) => [...learnedKeys(g)];

describe("child practice", () => {
  it("never shows a syllable or word the group cannot read", () => {
    for (const g of GROUPS) {
      const learned = learnedKeys(g);
      for (const part of all(g)) {
        const [letter] = practiceLetters([part], g);
        for (const text of [letter.show, ...letter.builds.map((b) => b.text), ...letter.words])
          expect(checkWord(text, learned).ok, `${part} ${text}`).toBe(true);
        for (const text of [letter.show, ...letter.words]) expect(segment(text).parts).toContain(part);
        for (const b of letter.builds) expect(segment(b.text).parts).toContain(part);
      }
    }
  });

  it("keeps practice short and skips parts not yet taught", () => {
    const g = getGroup("A");
    expect(practiceLetters(all(g), g)).toHaveLength(MAX_LETTERS);
    expect(practiceLetters(["C:బ"], g)).toEqual([]);
  });

  it("lists each missed word once", () => {
    expect(missedWords(["ఆవు పాలు.", "ఆవు."], { marks: ["notyet", "right", "notyet"] })).toEqual(["ఆవు"]);
  });

  it("reads aloud only learned syllables and word-bank words", () => {
    const g = getGroup("B");
    for (const part of all(g)) {
      const [letter] = practiceLetters([part], g);
      for (const text of [letter.show, ...letter.builds.map((b) => b.text), ...letter.words])
        expect(sayable(text), text).toBe(true);
    }
    for (const text of ["", "hello", "శ", "కమనరలతస", "అమ్మ వచ్చింది"]) expect(sayable(text), text).toBe(false);
  });
});
