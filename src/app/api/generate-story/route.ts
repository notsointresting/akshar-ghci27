import { NextResponse } from "next/server";
import { getTeacherAiSession, supabaseServer } from "../../../lib/supabase/server";
import { takeQuota } from "../../../lib/quota";
import { PROVIDERS, KEY_FIELD, providerReady, usesServerKey, withoutServerKeys, type AdapterEnv } from "../../../lib/story/settings";
import { checkStory, checkWord, isValidPartKey } from "../../../lib/engine";
import { adapterFromEnv, providerFailure, sarvamAdapter, StoryConfigurationError } from "../../../lib/story/adapters";
import { canCompose, composeStory } from "../../../lib/story/compose";
import { readyMadeStory } from "../../../lib/story/ready-made";
import { storyEnvironment } from "../../../lib/story/session-settings";
import { generateReadableStory } from "../../../lib/story/generate";
import { NoUsableStoryError } from "../../../lib/story/loop";
import type { StoryRequest } from "../../../lib/story/types";

export const maxDuration = 120;
/** Time for the sentence-pool writer before the other providers get their turn. */
const COMPOSE_MS = 35_000;

function validWords(input: unknown): input is string[] {
  return Array.isArray(input) && input.length <= 500 &&
    input.every((w) => typeof w === "string" && /^[\u0c00-\u0c7f]{1,80}$/u.test(w));
}

/** AI first: generate, check, repair (3 rounds), then word-bank fill. Hand-written stories are the backup.
 *  Only a readable story is returned. */
export async function POST(request: Request) {
  const session = await getTeacherAiSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Partial<StoryRequest> | null;
  if (
    !body ||
    !Array.isArray(body.learnedParts) ||
    !body.learnedParts.length || body.learnedParts.length > 150 ||
    !body.learnedParts.every((p) => typeof p === "string" && isValidPartKey(p)) ||
    (body.practiceParts !== undefined && (!Array.isArray(body.practiceParts) ||
      body.practiceParts.length > body.learnedParts.length ||
      !body.practiceParts.every((p) => body.learnedParts?.includes(p)))) ||
    !validWords(body.wordBank) || !body.wordBank.length ||
    (body.heartWords !== undefined && !validWords(body.heartWords)) ||
    typeof body.theme !== "string" ||
    !body.theme.trim() || body.theme.length > 120
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const req: StoryRequest = {
    learnedParts: body.learnedParts,
    practiceParts: body.practiceParts,
    wordBank: body.wordBank,
    heartWords: body.heartWords,
    theme: body.theme,
  };
  // Before the vowel signs are taught there are too few verbs, and any "story" is a word list.
  if (!canCompose(req, { checkStory, checkWord }))
    return NextResponse.json({ error: "too_few_letters" }, { status: 422 });
  const written = await writeWithAi(request, session, req);
  if (written.ok) return written;
  // Limit reached, provider busy or nothing readable: a hand-written story, when one fits these letters.
  const ready = readyMadeStory(req, { checkStory, checkWord });
  return ready ? NextResponse.json(ready) : written;
}

/** Sarvam first, then the other providers. Any failure comes back as an error response. */
async function writeWithAi(
  request: Request, session: NonNullable<Awaited<ReturnType<typeof getTeacherAiSession>>>, req: StoryRequest,
): Promise<NextResponse> {
  const server = process.env as AdapterEnv;
  let env = storyEnvironment(request, session);
  // A teacher who entered their own key keeps their provider; otherwise Sarvam writes first.
  const hasOwnKey = PROVIDERS.some((p) => env[KEY_FIELD[p]]?.trim() && env[KEY_FIELD[p]] !== server[KEY_FIELD[p]]);
  let sarvamKey = hasOwnKey ? undefined : process.env.SARVAM_API_KEY?.trim();
  if ((sarvamKey || usesServerKey(server, env)) &&
      !(await takeQuota(await supabaseServer(), session.userId, "story"))) {
    const own = withoutServerKeys(server, env);
    if (!own) return NextResponse.json({ error: "daily_limit" }, { status: 429 });
    env = own;
    sarvamKey = undefined;
  }
  const started = Date.now();
  if (sarvamKey) {
    const deadline = AbortSignal.timeout(COMPOSE_MS);
    const bounded: typeof fetch = (input, init) => fetch(input, { ...init, signal: deadline });
    try {
      return NextResponse.json(await composeStory(req, {
        adapter: sarvamAdapter(sarvamKey, bounded),
        checker: { checkStory, checkWord },
      }));
    } catch (e) {
      // Any failure falls through to the providers below.
      console.error(`[story] sentence pool failed: ${
        e instanceof NoUsableStoryError ? e.message : providerFailure(e)}`);
      // With no other provider to try, say what happened rather than "not set up".
      if (!PROVIDERS.some((p) => providerReady(p, env)))
        return e instanceof NoUsableStoryError
          ? NextResponse.json({ error: "not_readable" }, { status: 422 })
          : NextResponse.json({ error: "providers_busy" }, { status: 503 });
    }
  }
  try {
    // What the sentence pool used comes out of the other providers' time.
    const left = sarvamKey ? Math.max(100_000 - (Date.now() - started), 20_000) : undefined;
    const result = await generateReadableStory(req, adapterFromEnv(env, undefined, undefined, left));
    if (!result.readable) {
      console.error(`[story] not readable after ${result.rounds} rounds (${result.provider})`);
      return NextResponse.json({ error: "not_readable" }, { status: 422 });
    }
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof StoryConfigurationError) {
      console.error("[story] no configured story provider");
      return NextResponse.json({ error: "model_not_configured" }, { status: 503 });
    }
    if (e instanceof NoUsableStoryError) {
      console.error("[story] all model replies were unusable");
      return NextResponse.json({ error: "not_readable" }, { status: 422 });
    }
    const failure = providerFailure(e);
    console.error(`[story] generation failed: ${failure}`);
    if (["rate_limit", "timeout", "http_503"].includes(failure))
      return NextResponse.json({ error: "providers_busy" }, { status: 503 });
    return NextResponse.json({ error: "generation_failed" }, { status: 502 });
  }
}
