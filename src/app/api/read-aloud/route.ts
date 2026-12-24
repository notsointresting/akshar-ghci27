import { NextResponse } from "next/server";
import { takeQuota } from "../../../lib/quota";
import { adapterFromEnv, fallbackAdapter, providerFailure, sarvamAdapter, StoryConfigurationError } from "../../../lib/story/adapters";
import { parseReadAloud, writeReadAloud, type Grade } from "../../../lib/story/read-aloud";
import { storyEnvironment } from "../../../lib/story/session-settings";
import { KEY_FIELD, PROVIDERS, providerReady, usesServerKey, withoutServerKeys, type AdapterEnv } from "../../../lib/story/settings";
import { getTeacherAiSession, supabaseServer } from "../../../lib/supabase/server";

export const maxDuration = 90;

/** A story for the teacher to read aloud. Same sign-in and daily AI limit as reading stories. */
export async function POST(request: Request) {
  const session = await getTeacherAiSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { grade?: unknown; theme?: unknown } | null;
  const grade = body?.grade;
  const theme = typeof body?.theme === "string" ? body.theme.trim() : "";
  if (![1, 2, 3].includes(grade as number) || !theme || theme.length > 120)
    return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const server = process.env as AdapterEnv;
  let env = storyEnvironment(request, session);
  const hasOwnKey = PROVIDERS.some((p) => env[KEY_FIELD[p]]?.trim() && env[KEY_FIELD[p]] !== server[KEY_FIELD[p]]);
  let sarvamKey = hasOwnKey ? undefined : process.env.SARVAM_API_KEY?.trim();
  if ((sarvamKey || usesServerKey(server, env)) &&
      !(await takeQuota(await supabaseServer(), session.userId, "story"))) {
    const own = withoutServerKeys(server, env);
    if (!own) return NextResponse.json({ error: "daily_limit" }, { status: 429 });
    env = own;
    sarvamKey = undefined;
  }

  // One deadline for all Sarvam calls; with the others' 45 s it stays inside the browser's 85 s.
  const deadline = AbortSignal.timeout(35_000);
  const bounded: typeof fetch = (input, init) => fetch(input, { ...init, signal: deadline });
  const others = PROVIDERS.some((p) => providerReady(p, env));
  const chain = [
    ...(sarvamKey ? [sarvamAdapter(sarvamKey, bounded)] : []),
    ...(others ? [adapterFromEnv(env, fetch, parseReadAloud, 45_000)] : []),
  ];
  try {
    return NextResponse.json(await writeReadAloud(fallbackAdapter(chain, parseReadAloud), grade as Grade, theme));
  } catch (e) {
    if (e instanceof StoryConfigurationError)
      return NextResponse.json({ error: "model_not_configured" }, { status: 503 });
    const failure = providerFailure(e);
    console.error(`[read-aloud] generation failed: ${failure}`);
    if (["rate_limit", "timeout", "http_503"].includes(failure))
      return NextResponse.json({ error: "providers_busy" }, { status: 503 });
    return NextResponse.json({ error: "generation_failed" }, { status: 502 });
  }
}
