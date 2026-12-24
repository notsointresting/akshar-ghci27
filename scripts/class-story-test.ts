// The Dec 23 go or no-go test: ten class stories from the app's own AI, saved unedited for rating.
// By hand only: npx tsx scripts/class-story-test.ts [how many, 1 to 10] [gemini | sarvam]
// Needs GEMINI_API_KEY or SARVAM_API_KEY in the environment, never in a file.
// Run it with 1 first. A story makes 5 calls, 6 if its first draft is refused. Every attempt is saved,
// failures included; a theme that failed is tried again on the next run.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as engine from "../src/lib/engine";
import { geminiAdapter, sarvamAdapter, type AdapterEnv } from "../src/lib/story/adapters";
import { writeClassStory } from "../src/lib/story/class-story";

// Round 1 (Dec 22, class-stories.json) read too much like single words; see the agent log.
const OUT = "data/eval/class-stories-round2.json";
const THEMES = ["వాన, పడవ", "పండగ", "గంట", "గాలిపటం", "సంత", "చీమ, కాకి", "నది", "పలక", "బంతి ఆట", "బడి తోట"];
const LESSONS = [8, 14, 19];

async function main() {
  const count = Number(process.argv[2] ?? 1);
  const sarvam = process.argv[3] === "sarvam";
  const key = sarvam ? process.env.SARVAM_API_KEY : process.env.GEMINI_API_KEY;
  if (!key?.trim()) throw new Error("API key missing. No requests sent.");
  const adapter = sarvam ? sarvamAdapter(key) : geminiAdapter({ ...process.env } as AdapterEnv);
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error("Choose 1 to 10 stories.");
  const groups = LESSONS.map((lesson) => ({
    id: `lesson-${lesson}`,
    learnedParts: engine.apTextbookOrder.steps.filter((s) => s.step <= lesson).flatMap((s) => s.parts),
  }));
  const rows: { theme: string; [k: string]: unknown }[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
  const todo = THEMES.filter((t) => !rows.some((r) => r.theme === t && !r.error)).slice(0, count);
  for (const theme of todo) {
    const started = Date.now();
    let result: object;
    try {
      result = await writeClassStory(adapter, engine, theme, groups);
    } catch (e) {
      result = { error: e instanceof Error ? `${e.name}: ${e.message}` : "error" };
    }
    rows.push({ theme, lessons: LESSONS, date: new Date().toISOString(), seconds: Math.round((Date.now() - started) / 1000), ...result });
    // Saved after each story, so a limit or crash loses nothing.
    writeFileSync(OUT, JSON.stringify(rows, null, 2) + "\n");
    console.log(JSON.stringify(rows.at(-1), null, 2));
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "error");
  process.exit(1);
});
