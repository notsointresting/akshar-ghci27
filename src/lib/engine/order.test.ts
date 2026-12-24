import { describe, expect, it } from "vitest";
import { apTextbookOrder, PRESETS, researchOrder, seedWordBank } from "./presets";
import {
  checkWordList,
  isValidPartKey,
  learnedAtStep,
  stepOfPart,
  stepOfWord,
  validateOrder,
} from "./order";
import { validateWordBank, decodableWords, heartWordsOf, wordsPractising } from "./wordbank";
import { checkWord } from "./check";

const allConsonants = (order: typeof researchOrder) =>
  new Set(order.steps.flatMap((s) => s.parts).filter((p) => p.startsWith("C:")));

describe("presets", () => {
  it.each(Object.values(PRESETS))("$id is a valid order", (order) => {
    expect(validateOrder(order)).toEqual([]);
  });
  it("marks the research preset as draft and the textbook preset with a known status", () => {
    expect(researchOrder.status).toBe("draft");
    // The textbook order moves from placeholder to draft (our lesson list) to reviewed.
    expect(["placeholder", "draft", "reviewed"]).toContain(apTextbookOrder.status);
  });
  it("research order has 7 steps with doubled consonants at step 6", () => {
    expect(researchOrder.steps).toHaveLength(7);
    expect(stepOfPart(researchOrder, "H:మ")).toBe(6);
    expect(researchOrder.steps[0].parts).toEqual(
      expect.arrayContaining(["V:అ", "V:ఆ", "C:ప", "C:డ", "C:వ", "C:ర", "C:క", "C:జ", "C:ల", "C:మ", "C:త"]),
    );
  });
  it("research order teaches every consonant; textbook order teaches some, none unknown", () => {
    expect(allConsonants(researchOrder).size).toBe(34);
    // A real Class 1 lesson list may not reach every consonant, so only the placeholder must have all 34.
    const textbook = allConsonants(apTextbookOrder).size;
    expect(textbook).toBeGreaterThan(0);
    expect(textbook).toBeLessThanOrEqual(34);
    if (apTextbookOrder.status === "placeholder") expect(textbook).toBe(34);
  });
  it("research order puts frequent consonants before rare aspirates", () => {
    expect(stepOfPart(researchOrder, "C:ప")!).toBeLessThan(stepOfPart(researchOrder, "C:ఘ")!);
  });
});

describe("validateOrder", () => {
  const base = { id: "x", name: "x", status: "draft" as const, source: "t" };
  it("catches duplicate parts, bad keys, empty steps, bad numbering", () => {
    const errors = validateOrder({
      ...base,
      steps: [
        { step: 1, parts: ["C:క"] },
        { step: 3, parts: ["C:క", "X:క", "C:a"] },
        { step: 3, parts: [] },
      ],
    });
    expect(errors.join("|")).toMatch(/already taught at step 1/);
    expect(errors.join("|")).toMatch(/bad part key "X:క"/);
    expect(errors.join("|")).toMatch(/bad part key "C:a"/);
    expect(errors.join("|")).toMatch(/is empty/);
    expect(errors.join("|")).toMatch(/step numbers/);
  });
  it("rejects an order with no steps", () => {
    expect(validateOrder({ ...base, steps: [] })).toContain("order has no steps");
  });
});

describe("isValidPartKey", () => {
  it("checks the letter against its kind", () => {
    expect(isValidPartKey("C:క")).toBe(true);
    expect(isValidPartKey("S:ా")).toBe(true);
    expect(isValidPartKey("S:క")).toBe(false);
    expect(isValidPartKey("V:క")).toBe(false);
    expect(isValidPartKey("M:ం")).toBe(true);
    expect(isValidPartKey("C:")).toBe(false);
    expect(isValidPartKey("కమ")).toBe(false);
  });
});

describe("learnedAtStep", () => {
  it("is cumulative and grows each step", () => {
    let prev = 0;
    for (let i = 0; i <= researchOrder.steps.length; i++) {
      const n = learnedAtStep(researchOrder, i).size;
      expect(n).toBeGreaterThanOrEqual(prev);
      prev = n;
    }
    expect(learnedAtStep(researchOrder, 0).size).toBe(0);
    expect(learnedAtStep(researchOrder, 99).size).toBe(learnedAtStep(researchOrder, 7).size);
  });
});

describe("stepOfWord", () => {
  it.each([
    ["కమల", 1],
    ["కాకి", 4],
    ["ఉంది", 5],
    ["అమ్మ", 6],
    ["స్త్రీ", 7],
  ])("%s is readable from step %i", (word, step) => {
    expect(stepOfWord(researchOrder, word)).toBe(step);
  });
  it("is null for words the order can never reach", () => {
    expect(stepOfWord(researchOrder, "క్")).toBeNull();
    expect(stepOfWord(researchOrder, "cat")).toBeNull();
    expect(stepOfWord(researchOrder, "")).toBeNull();
    expect(stepOfWord({ ...researchOrder, steps: researchOrder.steps.slice(0, 1) }, "కాకి")).toBeNull();
  });
  it("agrees with checkWord at every step", () => {
    for (const w of ["కమల", "కాకి", "ఉంది", "అమ్మ", "స్త్రీ"]) {
      const at = stepOfWord(researchOrder, w)!;
      expect(checkWord(w, learnedAtStep(researchOrder, at)).ok).toBe(true);
      expect(checkWord(w, learnedAtStep(researchOrder, at - 1)).ok).toBe(false);
    }
  });
});

describe("checkWordList", () => {
  it("checks a list against any step", () => {
    const r = checkWordList(["కమల", "కాకి"], researchOrder, 1);
    expect(r.map((x) => x.ok)).toEqual([true, false]);
    expect(checkWordList(["కమల", "కాకి"], researchOrder, 4).map((x) => x.ok)).toEqual([true, true]);
  });
});

describe("seed word bank", () => {
  it("is valid", () => {
    expect(validateWordBank(seedWordBank)).toEqual([]);
  });
  it("is fully readable by the end of the research order, except heart words", () => {
    const learned = learnedAtStep(researchOrder, 7);
    const bad = seedWordBank.words.filter((w) => !w.heart && !checkWord(w.text, learned).ok);
    expect(bad.map((w) => w.text)).toEqual([]);
  });
  it("has usable words at step 1", () => {
    const words = decodableWords(seedWordBank, learnedAtStep(researchOrder, 1)).map((w) => w.text);
    expect(words).toEqual(expect.arrayContaining(["కమల", "తల", "పడవ"]));
    expect(words).not.toContain("రాము");
  });
  it("lists heart words and finds words that practise a part", () => {
    expect(heartWordsOf(seedWordBank)).toContain("ఉంది");
    const names = wordsPractising(seedWordBank.words, "H:మ").map((w) => w.text);
    expect(names).toContain("అమ్మ");
  });
  it("includes heart words when asked", () => {
    const l = learnedAtStep(researchOrder, 1);
    expect(decodableWords(seedWordBank, l, { includeHeart: true }).map((w) => w.text)).toContain("ఉంది");
    expect(decodableWords(seedWordBank, l).map((w) => w.text)).not.toContain("ఉంది");
  });
});

describe("validateWordBank", () => {
  const ok = { version: 1 as const, source: "s", licence: "l", words: [{ text: "కమల" }] };
  it("accepts a good bank", () => expect(validateWordBank(ok)).toEqual([]));
  it("catches duplicates, non-Telugu, spaces, missing licence, non-NFC", () => {
    const e = validateWordBank({
      ...ok,
      licence: "",
      words: [{ text: "కమల" }, { text: "కమల" }, { text: "cat" }, { text: "క మ" }, { text: "క\u0c46\u0c56" }, { text: "12" }],
    }).join("|");
    expect(e).toMatch(/licence is required/);
    expect(e).toMatch(/duplicate/);
    expect(e).toMatch(/unknown characters/);
    expect(e).toMatch(/contains whitespace/);
    expect(e).toMatch(/not in NFC/);
    expect(e).toMatch(/no Telugu letters/);
  });
});
