import { describe, expect, it } from "vitest";
import data from "../../../data/demo/comparisons.json";
import { researchOrder } from "../engine";
import { compare, percent, type Comparison } from "./compare";

const output = (sentences: string[]) => ({ model: "test", date: "2026-12-22", title: sentences[0], sentences: [] as string[] });

describe("compare", () => {
  it("counts readable words against the step's letters", () => {
    const item: Comparison = {
      id: "t",
      orderId: researchOrder.id,
      step: 1,
      theme: "test",
      plain: output(["xyz abc"]),
      checked: { ...output(["xyz"]), rounds: 1 },
    };
    const { plain } = compare([item]);
    expect([plain.readable, plain.total, percent(plain)]).toEqual([0, 2, 0]);
  });
  it("never rounds up to 100", () => {
    expect(percent({ readable: 199, total: 200 })).toBe(99);
    expect(percent({ readable: 0, total: 0 })).toBe(0);
  });
  it("only shows checked stories the checker fully accepts", () => {
    for (const row of compare(data.items as Comparison[]).rows) expect(percent(row.checked), row.item.id).toBe(100);
  });
});
