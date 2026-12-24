import { getTeacherAiSession, supabaseServer } from "../../../lib/supabase/server";
import { takeQuota } from "../../../lib/quota";
import type { StoryProvider } from "../../../lib/story/types";
import { adapterForProvider, providerFailure } from "../../../lib/story/adapters";
import { effectiveSettings, isProvider, providerReady, publicSettings, KEY_FIELD, validateSettingsPatch, type AdapterEnv } from "../../../lib/story/settings";
import { readSessionSettings, sealSettings, sessionCookie, storyEnvironment } from "../../../lib/story/session-settings";

const json = (body: unknown, status = 200, cookie?: string) => Response.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store, max-age=0", ...(cookie && { "Set-Cookie": cookie }) },
});

export async function GET(request: Request) {
  const session = await getTeacherAiSession();
  if (!session) return json({ error: "unauthorized" }, 401);
  return json(publicSettings(process.env as AdapterEnv, readSessionSettings(request, session), true));
}

/** Next may normalize request.url to its listening host; match the actual HTTP origin. */
function sameOrigin(request: Request) {
  try {
    const url = new URL(request.url);
    const host = request.headers.get("host") ?? url.host;
    const scheme = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
    if (!["http", "https"].includes(scheme)) return false;
    const expected = new URL(`${scheme}://${host}`).origin;
    return request.headers.get("origin") === expected;
  } catch {
    return false;
  }
}

/** Only the verified teacher's current session can save or use these temporary keys. */
export async function POST(request: Request) {
  const session = await getTeacherAiSession();
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!sameOrigin(request) ||
      !request.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "bad_request" }, 400);
  const raw = await request.text();
  if (raw.length > 16_000) return json({ error: "bad_request" }, 400);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "bad_request" }, 400); }
  if (body?.action === "clear") {
    return json(publicSettings(process.env as AdapterEnv, {}, true), 200, sessionCookie("", true));
  }
  if (body?.action === "save") {
    const patch = validateSettingsPatch(body.patch);
    if (!patch) return json({ error: "invalid_settings" }, 400);
    const stored = effectiveSettings(readSessionSettings(request, session), patch);
    try {
      const cookie = sessionCookie(sealSettings(session, stored));
      return json(publicSettings(process.env as AdapterEnv, stored, true), 200, cookie);
    } catch {
      return json({ error: "invalid_settings" }, 400);
    }
  }
  if (body?.action === "test" && isProvider(body.provider)) {
    const env = storyEnvironment(request, session);
    if (!providerReady(body.provider, env)) return json({ error: "not_configured" }, 400);
    const field = KEY_FIELD[body.provider as StoryProvider];
    if (env[field] === (process.env as AdapterEnv)[field] &&
        !(await takeQuota(await supabaseServer(), session.userId, "story")))
      return json({ error: "rate_limit" }, 429);
    const deadline = AbortSignal.timeout(20_000);
    try {
      const adapter = adapterForProvider(body.provider, env,
        (input, init) => fetch(input, { ...init, signal: deadline }));
      const reply = await adapter.complete({
        system: "Return only JSON: {\"ok\":true}.",
        user: "Connection test. No classroom data.",
      });
      const result = JSON.parse(reply.trim());
      if (result?.ok !== true) return json({ error: "invalid_response" }, 502);
      return json({ ok: true });
    } catch (error) {
      return json({ error: providerFailure(error) }, 502);
    }
  }
  return json({ error: "bad_request" }, 400);
}
