// Tries the "New lesson" steps with the real AI: page photos in, five parts and three groups' lines out.
// By hand only: npx tsx scripts/new-lesson-test.ts <name> <page1.jpg> [page2.jpg ...]
// Needs GEMINI_API_KEY in the environment, never in a file. Makes up to 19 calls.
// Saves data/eval/new-lesson-<name>.json, unedited. Do not commit the page pictures.
import { readFileSync, writeFileSync } from "node:fs";
import * as engine from "../src/lib/engine";
import { LESSON_GROUPS } from "../src/lib/screens/lesson";
import { geminiAdapter, patientAdapter, type AdapterEnv } from "../src/lib/story/adapters";
import { writeLessonLines } from "../src/lib/story/lesson-lines";
import { findParts } from "../src/lib/story/lesson-parts";

async function timed<T>(work: Promise<T>) {
  const started = Date.now();
  const failed = (e: unknown) => ({ error: e instanceof Error ? `${e.name}: ${e.message}` : "error" });
  const value = await work.catch(failed);
  return { seconds: Math.round((Date.now() - started) / 1000), value };
}

async function main() {
  const [name, ...pages] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(name ?? "") || !pages.length) throw new Error("Give a name and one or more page pictures.");
  if (!process.env.GEMINI_API_KEY?.trim()) throw new Error("API key missing. No requests sent.");
  const adapter = patientAdapter(geminiAdapter({ ...process.env } as AdapterEnv));
  const parts = await timed(findParts(adapter, { images: pages.map((p) => readFileSync(p).toString("base64")) }));
  const lesson = parts.value;
  const groups = "error" in lesson ? [] : await Promise.all(LESSON_GROUPS.map(async (g) => ({
    group: g.id, ...await timed(writeLessonLines(adapter, engine, lesson, [{ id: g.id, learnedParts: [...g.learned] }], "high")),
  })));
  const out = `data/eval/new-lesson-${name}.json`;
  writeFileSync(out, JSON.stringify({ name, model: adapter.name, date: new Date().toISOString(), parts, groups }, null, 2) + "\n");
  console.log(readFileSync(out, "utf8"));
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "error");
  process.exit(1);
});
