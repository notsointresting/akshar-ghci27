// Manual comparison only. See data/eval/README.md for the no-install command.
import { readFileSync, writeFileSync } from "node:fs";
import { geminiAdapter, openRouterAdapter } from "../src/lib/story/adapters";
import { runBakeoff, summarize } from "../src/lib/story/bakeoff";

const env = process.env;
const list = (v = "") => [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))];
const router = list(env.BAKEOFF_OPENROUTER_MODELS);
const gemini = list(env.BAKEOFF_GEMINI_MODELS);
const runs = Number(process.argv[2] ?? 3);
if (!Number.isInteger(runs) || runs < 1 || runs > 3)
  throw new Error("Choose 1 to 3 runs per prompt.");
if (!env.OPENROUTER_API_KEY || !env.GEMINI_API_KEY)
  throw new Error("Model credentials missing. No requests sent or results written.");
if (router.length !== 2 || !router.every((id) => /^[\w.-]+\/[\w.-]+:free$/.test(id)) ||
    gemini.length !== 1 || gemini[0] !== "gemini-flash-latest")
  throw new Error("Choose two distinct :free OpenRouter models and gemini-flash-latest.");

const adapters = [
  ...router.map((m) => openRouterAdapter({ ...env, OPENROUTER_MODEL: m })),
  ...gemini.map((m) => geminiAdapter({ ...env, GEMINI_MODEL: m })),
];
// Wrapped in main(): the repo is CommonJS, so top-level await fails under tsx.
async function main() {
  const requests = JSON.parse(readFileSync("data/eval/bakeoff-requests.json", "utf8"));
  const rows = await runBakeoff(adapters, requests, runs);
  const out = { date: new Date().toISOString(), summary: summarize(rows), rows };
  writeFileSync(`data/eval/bakeoff-${out.date.slice(0, 10)}.json`, JSON.stringify(out, null, 2) + "\n");
  console.table(out.summary);
}
main().catch((e) => {
  console.error(e instanceof Error ? e.name : "error");
  process.exit(1);
});
