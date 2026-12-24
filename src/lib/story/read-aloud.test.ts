import { describe, expect, it } from "vitest";
import { mockAdapter } from "./adapters";
import { parseReadAloud, READ_ALOUD_SYSTEM, writeReadAloud } from "./read-aloud";

const reply = (n: number) => JSON.stringify({
  title: "బంతి", sentences: Array.from({ length: n }, () => "రవి బంతి తెచ్చాడు."), moral: "నీతి: పంచుకోవడం మంచిది.",
});

describe("read-aloud stories", () => {
  it("sends the teacher prompt with grade lengths", () => {
    expect(READ_ALOUD_SYSTEM).toContain("expert Telugu primary school teacher");
    expect(READ_ALOUD_SYSTEM).toContain("Grade 3: 6–8 sentences");
  });
  it("returns title, sentences and the moral without its label", () => {
    expect(parseReadAloud(reply(3)).moral).toBe("పంచుకోవడం మంచిది.");
  });
  it("rejects a reply with no moral", () => {
    expect(() => parseReadAloud('{"title":"బంతి","sentences":["రవి వచ్చాడు.","రవి ఆడాడు."]}')).toThrow();
  });
  it("asks once more when the length does not suit the class", async () => {
    const adapter = mockAdapter([reply(3), reply(7)]);
    expect((await writeReadAloud(adapter, 3, "బంతి")).sentences).toHaveLength(7);
    expect(adapter.calls).toHaveLength(2);
  });
});
