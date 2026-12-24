/**
 * Run by hand: live stories from the sentence-pool writer, saved unedited.
 *   SARVAM_API_KEY=... npx tsx scripts/compose-demo.ts out.json ap-textbook-placeholder:18:"తాత, తోట" ...
 */
import { writeFileSync } from "node:fs";
import { checkStory, checkWord, learnedAtStep, PRESETS, seedWordBank, decodableWords } from "../src/lib/engine";
import { sarvamAdapter } from "../src/lib/story/adapters";
import { composeStory } from "../src/lib/story/compose";

async function main() {
  const [out, ...jobs] = process.argv.slice(2);
  const key = process.env.SARVAM_API_KEY;
  if (!key || !out || !jobs.length) throw new Error("need SARVAM_API_KEY, an output file and order:step:theme jobs");
  const results = [];
  for (const job of jobs) {
    const [orderId, step, theme] = job.split(":");
    const learned = learnedAtStep(PRESETS[orderId], Number(step));
    const started = Date.now();
    try {
      const r = await composeStory(
        { learnedParts: [...learned], theme, wordBank: decodableWords(seedWordBank, learned).map((w) => w.text) },
        { adapter: sarvamAdapter(key), checker: { checkStory, checkWord } },
      );
      results.push({ orderId, step: Number(step), theme, model: r.provider, date: new Date().toISOString().slice(0, 10),
        rounds: r.rounds, seconds: Math.round((Date.now() - started) / 1000), story: r.story });
    } catch (e) {
      results.push({ orderId, step: Number(step), theme, error: e instanceof Error ? e.message : "unknown" });
    }
  }
  writeFileSync(out, JSON.stringify(results, null, 2) + "\n");
  console.log(`${results.filter((r) => "story" in r).length}/${results.length} stories`);
}
main();
