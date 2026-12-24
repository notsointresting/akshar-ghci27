import { checkStory, checkWord } from "../engine";
import { adapterFromEnv } from "./adapters";
import { generateChecked } from "./loop";
import { parseStory } from "./parse";
import { buildPrompt } from "./prompt";
import type { LoopResult, ModelAdapter, Story, StoryRequest } from "./types";

export { parseStory };

/** One raw model call, parsed. Used by the bake-off; the app uses generateReadableStory. */
export async function generateStory(
  req: StoryRequest,
  adapter: ModelAdapter = adapterFromEnv(),
): Promise<Story> {
  return parseStory(await adapter.complete(buildPrompt(req)));
}

/** Generate, check with the engine, repair up to 3 rounds, then word-bank fill. */
export function generateReadableStory(
  req: StoryRequest,
  adapter: ModelAdapter = adapterFromEnv(),
): Promise<LoopResult> {
  return generateChecked(req, { adapter, checker: { checkStory, checkWord } });
}
