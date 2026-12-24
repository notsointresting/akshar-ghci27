import { describe, expect, it } from "vitest";
import requests from "../../../data/eval/bakeoff-requests.json";
import { decodableWords, learnedAtStep, researchOrder, seedWordBank } from "../engine";
import { mockAdapter } from "./adapters";
import { runBakeoff, summarize } from "./bakeoff";

describe("story model comparison", () => {
  it("uses seed words readable at the requested research steps", () => {
    expect(requests.map((r) => r.id)).toEqual(["step3-animals", "step6-school"]);
    for (const { id, req } of requests) {
      const learned = learnedAtStep(researchOrder, Number(id.slice(4, 5)));
      expect(req.learnedParts).toEqual([...learned]);
      const words = decodableWords(seedWordBank, learned).filter((w) => !w.heart);
      expect(req.wordBank).toEqual(words.map((w) => w.text));
      expect(words.length).toBeGreaterThan(0);
    }
  });

  it("reports failed attempts without saving arbitrary provider messages", async () => {
    const bad = mockAdapter(["invalid"]);
    const failed = { name: "failed", complete: async () => { throw new Error("private detail"); } };
    const rows = await runBakeoff([bad, failed], requests.slice(0, 1), 1);
    expect(rows.map((r) => r.rounds)).toEqual([3, 1]);
    expect(JSON.stringify(rows)).not.toContain("private detail");
    expect(summarize(rows)[0]).toMatchObject({ failures: 1, readable: 0, meanRounds: 3 });
  });

  it("keeps three trials per prompt separate for every model", async () => {
    const word = requests[0].req.wordBank[0];
    const reply = JSON.stringify({ title: word, sentences: Array(5).fill(word), questions: Array(3).fill(word) });
    const models = ["a", "b", "c"].map((id) => mockAdapter([reply], id));
    const results = summarize(await runBakeoff(models, requests, 3));
    expect(results).toHaveLength(3);
    for (const row of results)
      expect(row).toMatchObject({ runs: 6, readable: 1, readableNoFill: 1, failures: 0, meanRounds: 1 });
  });
});
