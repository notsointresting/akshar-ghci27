import { describe, expect, it } from "vitest";
import { checkStory, checkWord, failingWords, heartSet, storyMeasures } from "./check";

const learned = new Set(["C:క", "C:మ", "C:ల", "C:ద", "V:అ", "S:ా", "S:ి"]);
const heart = heartSet(["ఉంది", "ఇది"]);

describe("checkWord", () => {
  it("passes a learned word", () => {
    expect(checkWord("కామ", learned)).toMatchObject({ ok: true, missing: [], unknown: [] });
  });
  it("lists each missing part once", () => {
    expect(checkWord("కీకీ", learned).missing).toEqual(["S:ీ"]);
  });
  it("needs both the letter and the vattu for a conjunct", () => {
    expect(checkWord("మ్మ", learned).missing).toEqual(["H:మ"]);
    expect(checkWord("మ్మ", new Set([...learned, "H:మ"])).ok).toBe(true);
  });
  it("rejects English, digits and stray signs", () => {
    expect(checkWord("cat", learned).ok).toBe(false);
    expect(checkWord("కమల3", learned).ok).toBe(false);
    expect(checkWord("ాక", learned).ok).toBe(false);
  });
  it("lets a heart word through whole and marks it", () => {
    const r = checkWord("ఉంది", learned, { heartWords: heart });
    expect(r).toMatchObject({ ok: true, heart: true });
    expect(r.missing.length).toBeGreaterThan(0);
  });
  it("does not mark a decodable word as heart", () => {
    expect(checkWord("కమల", learned, { heartWords: heart }).heart).toBeUndefined();
  });
  it("never lets unknown characters through as heart", () => {
    expect(checkWord("ఉందిa", learned, { heartWords: heartSet(["ఉందిa"]) }).ok).toBe(false);
  });
  it("matches heart words after normalisation", () => {
    expect(checkWord("ఇది", learned, { heartWords: heartSet(["ఇది"]) }).ok).toBe(true);
  });
});

describe("checkStory", () => {
  it("passes a fully learned story", () => {
    const r = checkStory(["కమల కామ.", "ద లా."], learned);
    expect(r.readable).toBe(true);
    expect(r.score).toBe(1);
  });
  it("scores partial stories", () => {
    const r = checkStory(["కామ కీ"], learned);
    expect(r.readable).toBe(false);
    expect(r.score).toBe(0.5);
  });
  it("is not readable when empty or punctuation only", () => {
    expect(checkStory([], learned).readable).toBe(false);
    expect(checkStory(["... - !"], learned).readable).toBe(false);
  });
  it("ignores punctuation-only tokens in the count", () => {
    expect(checkStory(["కమల - కమల"], learned).words).toHaveLength(2);
  });
  it("splits on punctuation without spaces", () => {
    expect(checkStory(["కమల,కామ"], learned).words.map((w) => w.word)).toEqual(["కమల", "కామ"]);
  });
  it("allows heart words up to the cap", () => {
    // 1 heart word in 10 = 10%: allowed.
    const ten = Array(9).fill("కమల").join(" ") + " ఇది";
    const r = checkStory([ten], learned, { heartWords: heart });
    expect(r.readable).toBe(true);
    expect(r.heartWords).toEqual(["ఇది"]);
    expect(r.heartShare).toBeCloseTo(0.1);
  });
  it("rejects a story over the heart-word cap", () => {
    const r = checkStory(["కమల ఇది కమల ఉంది"], learned, { heartWords: heart });
    expect(r.readable).toBe(false);
    expect(r.heartCapExceeded).toBe(true);
    expect(r.score).toBe(1);
  });
  it("respects a custom cap", () => {
    const r = checkStory(["కమల ఇది కమల ఉంది"], learned, { heartWords: heart, maxHeartShare: 0.5 });
    expect(r.readable).toBe(true);
  });
  it("lists failing words once", () => {
    const r = checkStory(["కీ కీ కమల రు"], learned);
    expect(failingWords(r).map((w) => w.word)).toEqual(["కీ", "రు"]);
  });
});

describe("storyMeasures", () => {
  it("counts aksharas, complex share and parts", () => {
    const m = storyMeasures(["అమ్మ కమల"]);
    expect(m).toMatchObject({ sentences: 1, words: 2, aksharas: 5, complexAksharas: 1 });
    expect(m.complexShare).toBeCloseTo(0.2);
    expect(m.aksharasPerSentence).toBe(5);
    expect(m.partsUsed).toEqual(["V:అ", "C:మ", "H:మ", "C:క", "C:ల"]);
  });
  it("averages over sentences and skips blank ones", () => {
    const m = storyMeasures(["కమల", "", "క మ ల ద"]);
    expect(m.sentences).toBe(2);
    expect(m.aksharasPerSentence).toBe(3.5);
  });
  it("is zeros for no text", () => {
    expect(storyMeasures([])).toMatchObject({ aksharas: 0, complexShare: 0, aksharasPerSentence: 0 });
  });
});
