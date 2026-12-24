import { checkStory, decodableWords, partsOf, seedWordBank } from "../engine";
import { learnedKeys, type DraftStory, type Group } from "../sample/data";
import { parseStory } from "../story/parse";
import type { StoryRequest } from "../story/types";

export function storyRequest(group: Group, theme: string, practice: string[] = []): StoryRequest {
  const learned = learnedKeys(group);
  const focus = new Set(practice.filter((p) => learned.has(p)));
  const words = decodableWords(seedWordBank, learned).filter((w) => !w.heart).map((w) => w.text);
  const matches = (word: string) => Number(partsOf(word).parts.some((p) => focus.has(p)));
  return {
    theme,
    learnedParts: [...new Set([...focus, ...learned])],
    wordBank: focus.size ? words.sort((a, b) => matches(b) - matches(a)) : words,
    ...(focus.size && { practiceParts: [...focus] }),
  };
}

/** Never trust a provider flag alone. Require real Telugu in every line, including the questions. */
export function checkedDraft(response: unknown, req: StoryRequest, groupId: string, id: string): DraftStory {
  const body = response as { readable?: boolean; story?: unknown } | null;
  if (body?.readable !== true || !body.story) throw new Error("not_readable");
  const story = parseStory(JSON.stringify(body.story));
  const learned = new Set(req.learnedParts);
  if (![story.title, ...story.sentences, ...story.questions].every((s) => checkStory([s], learned).readable))
    throw new Error("not_readable");
  return { id, groupId, theme: req.theme, ...story };
}

/** Import a teacher-supplied AI or handwritten JSON draft, with the same checker as automatic generation. */
export function manualDraft(raw: string, req: StoryRequest, groupId: string, id: string): DraftStory {
  const story = parseStory(raw);
  return checkedDraft({ readable: true, story }, req, groupId, id);
}

export type DraftErrorCode = "unauthorized" | "bad_request" | "not_readable" |
  "model_not_configured" | "generation_failed" | "daily_limit" | "providers_busy" | "too_few_letters";

export class DraftRequestError extends Error {
  constructor(public readonly code: DraftErrorCode) {
    super(code);
  }
}

export async function requestDraft(req: StoryRequest, groupId: string, id: string, send = fetch) {
  const res = await send("/api/generate-story", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal: AbortSignal.timeout(115_000),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const code: DraftErrorCode =
      res.status === 401 ? "unauthorized" :
      res.status === 400 ? "bad_request" :
      res.status === 422 ? (body?.error === "too_few_letters" ? "too_few_letters" : "not_readable") :
      res.status === 429 ? "daily_limit" :
      res.status === 503 && body?.error === "model_not_configured" ? "model_not_configured" :
      res.status === 503 && body?.error === "providers_busy" ? "providers_busy" :
      "generation_failed";
    throw new DraftRequestError(code);
  }
  try {
    return checkedDraft(await res.json(), req, groupId, id);
  } catch {
    throw new DraftRequestError("not_readable");
  }
}
