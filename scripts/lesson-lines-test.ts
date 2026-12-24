// The Dec 23 gate: the app's own AI writes each reading group's lines for five real textbook lessons,
// saved unedited for rating. test-lessons.json holds what happens in each part, in our own words, and
// single words from the lesson. It never holds the book's sentences.
// By hand only: npx tsx scripts/lesson-lines-test.ts [how many lessons, 1 to 5]
// Needs GEMINI_API_KEY in the environment, never in a file. A lesson makes 4 to 7 calls.
// Set GEMINI_MODEL=gemini-flash-latest for the stronger model.
// Set THINKING=low, medium or high to choose how long the model thinks. Each choice gets its own output file.
// Every attempt is saved, failures included; a lesson that failed is tried again on the next run.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as engine from "../src/lib/engine";
import { geminiAdapter, ProviderHttpError, type AdapterEnv } from "../src/lib/story/adapters";
import { writeLessonLines, type Lesson } from "../src/lib/story/lesson-lines";
import { DEFAULT_MODELS } from "../src/lib/story/settings";
import type { ModelAdapter, ModelPrompt } from "../src/lib/story/types";

// Round 1 (lesson-lines.json) had one refrain for every lesson, wrong verbs and many gaps; see the agent log.
// Round 2 used the model's own thinking time: good lines, but too slow and scarce to finish five lessons.
const MODEL = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODELS.gemini;
const THINKING = process.env.THINKING?.trim() ?? "";
const OUT = THINKING ? `data/eval/lesson-lines-${MODEL}-${THINKING}.json` : "data/eval/lesson-lines-round2.json";
const CACHE = join(tmpdir(), "akshar-lesson-lines-cache.json");
const KNOWN = [9, 15, 19];

async function main() {
  const count = Number(process.argv[2] ?? 1);
  if (!process.env.GEMINI_API_KEY?.trim()) throw new Error("API key missing. No requests sent.");
  if (!Number.isInteger(count) || count < 1 || count > 5) throw new Error("Choose 1 to 5 lessons.");
  if (THINKING && !["low", "medium", "high"].includes(THINKING)) throw new Error("THINKING is low, medium or high.");
  // Another model must not answer for this one, so the adapter's switch to a spare counts as busy.
  const gemini = geminiAdapter({ ...process.env } as AdapterEnv, async (url, init) => {
    if (!String(url).includes(`/${MODEL}:`)) return new Response(null, { status: 503 });
    const body = JSON.parse(String(init?.body));
    if (THINKING) body.generationConfig.thinkingConfig = { thinkingLevel: THINKING };
    return fetch(url, { ...init, body: JSON.stringify(body) });
  });
  // The free tier is slow and often busy: one call at a time, wait and retry, and keep every answer so
  // that the next run carries on from there. The cache holds prompts' hashes and replies, never the key.
  const cache: Record<string, string> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
  let queue: Promise<unknown> = Promise.resolve();
  const ask = async (prompt: ModelPrompt): Promise<string> => {
    const id = createHash("sha256").update(JSON.stringify([MODEL, THINKING, prompt])).digest("hex");
    for (let wait = 1; !cache[id]; wait++) {
      try {
        cache[id] = await gemini.complete(prompt);
        writeFileSync(CACHE, JSON.stringify(cache));
      } catch (e) {
        if (!(e instanceof ProviderHttpError) || ![429, 503].includes(e.status) || wait > 4) throw e;
        console.error(`HTTP ${e.status}, waiting ${wait} min`);
        await new Promise((r) => setTimeout(r, wait * 60_000));
      }
    }
    return cache[id];
  };
  const adapter: ModelAdapter = {
    name: gemini.name,
    complete: (prompt) => {
      const answer = queue.then(() => ask(prompt));
      queue = answer.catch(() => {});
      return answer;
    },
  };
  const lessons: (Lesson & { id: string })[] = JSON.parse(readFileSync("data/eval/test-lessons.json", "utf8"));
  const groups = KNOWN.map((lesson) => ({
    id: `lesson-${lesson}`,
    learnedParts: engine.apTextbookOrder.steps.filter((s) => s.step <= lesson).flatMap((s) => s.parts),
  }));
  const rows: { id: string; [k: string]: unknown }[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
  const todo = lessons.filter((l) => !rows.some((r) => r.id === l.id && !r.error)).slice(0, count);
  for (const lesson of todo) {
    const started = Date.now();
    let result: object;
    try {
      result = await writeLessonLines(adapter, engine, lesson, groups);
    } catch (e) {
      result = { error: e instanceof Error ? `${e.name}: ${e.message}` : "error" };
    }
    rows.push({ id: lesson.id, groups: KNOWN, models: [MODEL], thinking: THINKING || "default", date: new Date().toISOString(), seconds: Math.round((Date.now() - started) / 1000), ...result });
    // Saved after each lesson, so a limit or crash loses nothing.
    writeFileSync(OUT, JSON.stringify(rows, null, 2) + "\n");
    console.log(JSON.stringify(rows.at(-1), null, 2));
    if ("error" in result) break; // Out of quota for now: later lessons would only fail too.
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "error");
  process.exit(1);
});
