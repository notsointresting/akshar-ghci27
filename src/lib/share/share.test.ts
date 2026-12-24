import { describe, expect, it } from "vitest";
import { layout, storyBlocks } from "./layout";
import { imagePdf } from "./pdf";

describe("story sharing", () => {
  it("shares only the title, sentences and questions", () => {
    const saved = { title: "T", sentences: ["a b"], questions: ["q"], groupId: "A", childCode: "C01" };
    expect(storyBlocks(saved, "Q").map((b) => b.text)).toEqual(["T", "a b", "Q", "1. q"]);
  });

  it("wraps words and starts a new page when the sheet is full", () => {
    const pages = layout([{ text: "aa bb cc", size: 10, gap: 0 }], (t) => t.length, 5, 36);
    expect(pages.map((p) => p.map((l) => l.text))).toEqual([["aa bb", "cc"]]);
    expect(layout([{ text: "aa bb cc", size: 10, gap: 0 }], (t) => t.length, 2, 36)).toHaveLength(2);
  });

  it("writes a PDF whose cross-reference table points at every object", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = new TextDecoder("latin1").decode(imagePdf([{ jpeg, width: 1, height: 1 }, { jpeg, width: 1, height: 1 }]));
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    const xref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(xref, xref + 4)).toBe("xref");
    [...pdf.slice(xref).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) =>
      expect(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true),
    );
    expect(pdf).toContain("/Count 2");
  });
});
