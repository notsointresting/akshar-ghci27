import { describe, expect, it } from "vitest";
import { warmupProgress, warmupWords } from "./warmup";

describe("warmupWords", () => {
  it("ranks by aksharas instead of code units and keeps ties in story order", () => {
    expect(warmupWords(["డబ్బా కమల ఆవు కమలకు."])).toEqual(["కమలకు", "కమల", "డబ్బా", "ఆవు"]);
  });

  it("splits punctuation and removes duplicates after NFC normalization", () => {
    expect(warmupWords(["“పాలు,”పాలు! కై", "క\u0c46\u0c56।"])).toEqual(["పాలు", "కై"]);
  });

  it("skips seed heart words without dropping other words from the bank", () => {
    expect(warmupWords(["ఇది ఒక ఆవు. పాలు ఉంది."])).toEqual(["ఆవు", "పాలు"]);
  });

  it("returns no cards for empty or ineligible input", () => {
    expect(warmupWords([])).toEqual([]);
    expect(warmupWords(["… 123 ABC ఇది!"])).toEqual([]);
  });

  it("selects eight only after ranking the entire story", () => {
    const words = warmupWords(["కమల ఆవును చూసింది.", "ఆవు నీరు తాగింది.", "కమలకు పాలు కావాలి.", "కమల ఆవును అడిగింది."]);
    expect(words).toHaveLength(8);
    expect(words).toContain("అడిగింది");
    expect(words).not.toContain("పాలు");
  });
});

describe("warmupProgress", () => {
  it("counts only unique words present in the current deck", () => {
    expect(warmupProgress(["ఆవు", "పాలు"], ["ఆవు", "ఆవు", "కమల"])).toEqual({ total: 2, viewed: 1 });
  });
  it("handles an empty deck and completion without implying mastery", () => {
    expect(warmupProgress([], ["ఆవు"])).toEqual({ total: 0, viewed: 0 });
    expect(warmupProgress(["ఆవు", "పాలు"], ["పాలు", "ఆవు"])).toEqual({ total: 2, viewed: 2 });
  });
});
