import { checkStory, checkWord } from "../engine";
import { generateChecked } from "./loop";
import type { ModelAdapter, StoryRequest } from "./types";

export interface BakeoffRow {
  model: string;
  prompt: string;
  ok: boolean;
  rounds: number;
  usedWordBankFill: boolean;
  firstRoundScore: number;
  ms: number;
  error?: string;
}

/** Run every adapter over every request through the real loop. Results feed data/eval/. */
export async function runBakeoff(
  adapters: ModelAdapter[],
  requests: { id: string; req: StoryRequest }[],
  runs = 1,
): Promise<BakeoffRow[]> {
  const rows: BakeoffRow[] = [];
  for (const adapter of adapters)
    for (const { id, req } of requests)
      for (let i = 0; i < runs; i++) {
        const t0 = Date.now();
        let attempts = 0;
        const counted: ModelAdapter = {
          name: adapter.name,
          complete(prompt) {
            attempts++;
            return adapter.complete(prompt);
          },
        };
        try {
          const r = await generateChecked(req, { adapter: counted, checker: { checkStory, checkWord } });
          rows.push({
            model: adapter.name, prompt: id, ok: r.readable, rounds: r.rounds,
            usedWordBankFill: r.usedWordBankFill, firstRoundScore: r.history[0]?.score ?? 0,
            ms: Date.now() - t0,
          });
        } catch (e) {
          rows.push({
            model: adapter.name, prompt: id, ok: false, rounds: attempts, usedWordBankFill: false,
            firstRoundScore: 0, ms: Date.now() - t0, error: e instanceof Error && /^(?:(?:OpenRouter|Gemini) \d{3}|model_returned_nothing_usable)$/.test(e.message)
              ? e.message : "generation_failed",
          });
        }
      }
  return rows;
}

export function summarize(rows: BakeoffRow[]) {
  const by = new Map<string, BakeoffRow[]>();
  rows.forEach((r) => by.set(r.model, [...(by.get(r.model) ?? []), r]));
  return [...by].map(([model, rs]) => ({
    model,
    runs: rs.length,
    readable: rs.filter((r) => r.ok).length / rs.length,
    failures: rs.filter((r) => !r.ok).length,
    readableNoFill: rs.filter((r) => r.ok && !r.usedWordBankFill).length / rs.length,
    meanRounds: rs.reduce((a, r) => a + r.rounds, 0) / rs.length,
    meanFirstScore: rs.reduce((a, r) => a + r.firstRoundScore, 0) / rs.length,
    meanMs: Math.round(rs.reduce((a, r) => a + r.ms, 0) / rs.length),
  }));
}
