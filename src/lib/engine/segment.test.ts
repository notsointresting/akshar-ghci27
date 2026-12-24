import { describe, expect, it } from "vitest";
import { segment, tokenize, wordsOf, partsOf } from "./segment";

const texts = (w: string) => segment(w).aksharas.map((a) => a.text);

describe("segment", () => {
  it("splits plain consonants with the inherent vowel", () => {
    expect(texts("కమల")).toEqual(["క", "మ", "ల"]);
  });
  it("keeps a vowel sign inside its akshara", () => {
    expect(texts("కాకి")).toEqual(["కా", "కి"]);
    expect(partsOf("కాకి").parts).toEqual(["C:క", "S:ా", "C:క", "S:ి"]);
  });
  it("treats a doubled consonant as one complex akshara", () => {
    const s = segment("అమ్మ");
    expect(s.aksharas.map((a) => a.text)).toEqual(["అ", "మ్మ"]);
    expect(s.aksharas.map((a) => a.complex)).toEqual([false, true]);
    expect(s.parts).toEqual(["V:అ", "C:మ", "H:మ"]);
  });
  it("handles a three-deep conjunct with a vowel sign", () => {
    const s = segment("స్త్రీ");
    expect(s.aksharas).toHaveLength(1);
    expect(s.parts).toEqual(["C:స", "H:త", "H:ర", "S:ీ"]);
  });
  it("handles క్ష", () => {
    expect(segment("క్ష").parts).toEqual(["C:క", "H:ష"]);
  });
  it("reads sunna after a vowel and after a consonant", () => {
    expect(segment("ఉంది").parts).toEqual(["V:ఉ", "M:ం", "C:ద", "S:ి"]);
    expect(segment("పుస్తకం").parts.at(-1)).toBe("M:ం");
  });
  it("reads visarga and chandrabindu", () => {
    expect(segment("దుఃఖం").parts).toContain("M:ః");
    expect(segment("కఁ").parts).toEqual(["C:క", "M:ఁ"]);
  });
  it("gives the same parts for composed and decomposed ై", () => {
    const composed = "కై";
    const decomposed = "క\u0c46\u0c56";
    expect(segment(decomposed).parts).toEqual(segment(composed).parts);
    expect(segment(composed).parts).toEqual(["C:క", "S:ై"]);
  });
  it("reads all vowel signs", () => {
    for (const sign of ["ా", "ి", "ీ", "ు", "ూ", "ృ", "ె", "ే", "ై", "ొ", "ో", "ౌ"]) {
      expect(segment("క" + sign).parts).toEqual(["C:క", `S:${sign}`]);
    }
  });
  it("reads independent vowels, including ఋ", () => {
    for (const v of ["అ", "ఆ", "ఇ", "ఈ", "ఉ", "ఊ", "ఋ", "ఎ", "ఏ", "ఐ", "ఒ", "ఓ", "ఔ"]) {
      expect(segment(v).parts).toEqual([`V:${v}`]);
    }
  });
  it("ignores zero-width joiners", () => {
    expect(segment("క\u200cమ").parts).toEqual(["C:క", "C:మ"]);
    expect(segment("క్\u200dమ").parts).toEqual(["C:క", "H:మ"]);
  });
  it("skips punctuation", () => {
    expect(segment("కమల.").parts).toEqual(["C:క", "C:మ", "C:ల"]);
    expect(segment("“కమల”").unknown).toEqual([]);
  });
  it("flags Latin letters, ASCII digits and Telugu digits as unknown", () => {
    expect(segment("కa").unknown).toEqual(["a"]);
    expect(segment("క1").unknown).toEqual(["1"]);
    expect(segment("క౧").unknown).toEqual(["౧"]);
  });
  it("flags a vowel sign or modifier with no letter before it", () => {
    expect(segment("ా").unknown).toEqual(["ా"]);
    expect(segment("ం").unknown).toEqual(["ం"]);
  });
  it("flags a dangling virama", () => {
    expect(segment("క్").unknown).toEqual(["్"]);
    expect(segment("క్ా").unknown).toEqual(["్"]);
  });
  it("flags emoji and symbols", () => {
    expect(segment("క😀").unknown).toEqual(["😀"]);
  });
  it("returns nothing for an empty string", () => {
    expect(segment("")).toEqual({ aksharas: [], parts: [], unknown: [] });
  });
});

describe("tokenize", () => {
  it("keeps positions and separates words from gaps", () => {
    const t = tokenize("కమల, రాము.");
    expect(t.map((x) => [x.text, x.isWord])).toEqual([
      ["కమల", true],
      [", ", false],
      ["రాము", true],
      [".", false],
    ]);
    expect(t[2].start).toBe(5);
  });
  it("splits words glued by punctuation", () => {
    expect(wordsOf("కమల,రాము-పాప")).toEqual(["కమల", "రాము", "పాప"]);
  });
  it("keeps a joiner inside its word", () => {
    expect(wordsOf("క\u200cమ ల")).toEqual(["క\u200cమ", "ల"]);
  });
  it("normalises words", () => {
    expect(wordsOf("క\u0c46\u0c56")).toEqual(["కై"]);
  });
});
