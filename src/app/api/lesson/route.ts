import { NextResponse } from "next/server";
import * as engine from "../../../lib/engine";
import { takeQuota } from "../../../lib/quota";
import { LESSON_GROUPS } from "../../../lib/screens/lesson";
import { MAX_PAGES } from "../../../lib/screens/photo";
import { geminiAdapter, patientAdapter, providerFailure } from "../../../lib/story/adapters";
import { cleanLesson, findParts, UnreadableLesson } from "../../../lib/story/lesson-parts";
import { writeLessonLines } from "../../../lib/story/lesson-lines";
import { storyEnvironment } from "../../../lib/story/session-settings";
import type { AdapterEnv } from "../../../lib/story/settings";
import { getTeacherAiSession, supabaseServer } from "../../../lib/supabase/server";

export const maxDuration = 300;
/** Room to answer the browser before the platform stops us. */
const DEADLINE_MS = 280_000;
/** All pages together, about 3 MB: the platform refuses larger requests. */
const MAX_IMAGES = 4_000_000;

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * Two steps, so no request is too long:
 * - {step: "parts", images | text}: the five parts of a lesson.
 * - {step: "lines", lesson, group}: one reading group's lines, checked by the engine.
 * Gemini only, because the first step reads pictures. The photos are passed on and never stored.
 */
export async function POST(request: Request) {
  const session = await getTeacherAiSession();
  if (!session) return refuse("unauthorized", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const images = Array.isArray(body?.images) ? body.images as unknown[] : [];
  const readable = images.length <= MAX_PAGES && images.join("").length <= MAX_IMAGES &&
    images.every((i) => typeof i === "string" && /^[A-Za-z0-9+/]+=*$/.test(i));
  const group = LESSON_GROUPS.find((g) => g.id === body?.group);
  const lesson = cleanLesson(body?.lesson);
  const parts = body?.step === "parts" &&
    (images.length ? readable : text.length >= 20 && text.length <= 4000);
  if (!parts && !(body?.step === "lines" && group && lesson)) return refuse("bad_request", 400);

  const server = process.env as AdapterEnv;
  const env = storyEnvironment(request, session);
  if (!env.GEMINI_API_KEY?.trim()) return refuse("model_not_configured", 503);
  if (env.GEMINI_API_KEY === server.GEMINI_API_KEY &&
      !(await takeQuota(await supabaseServer(), session.userId, "story"))) return refuse("daily_limit", 429);

  const deadline = AbortSignal.timeout(DEADLINE_MS);
  const adapter = patientAdapter(geminiAdapter(env, (input, init) => fetch(input, { ...init, signal: deadline })));
  try {
    if (parts)
      return NextResponse.json(await findParts(adapter, images.length ? { images: images as string[] } : { text }));
    const result = await writeLessonLines(adapter, engine, lesson!, [{ id: group!.id, learnedParts: [...group!.learned] }], "high");
    return NextResponse.json({ model: result.provider, lines: result.parts.map((p) => p[0]) });
  } catch (e) {
    if (e instanceof UnreadableLesson) return refuse("unreadable", 422);
    const failure = providerFailure(e);
    console.error(`[lesson] ${body?.step} failed: ${failure}`);
    if (["rate_limit", "timeout", "http_503"].includes(failure)) return refuse("providers_busy", 503);
    return refuse("generation_failed", 502);
  }
}
