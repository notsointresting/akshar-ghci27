import { supabaseServer } from "@/lib/supabase/server";
import { takeQuota } from "@/lib/quota";
import { approvedSentence, sentenceAudio, sentenceStore } from "@/lib/tts/sentence";
import { synthesizeSentence } from "@/lib/tts/sarvam";
import { lessonLine } from "@/lib/screens/lesson";
import { sayable } from "@/lib/screens/practice";

class LimitReached extends Error {}

export async function POST(request: Request) {
  const client = await supabaseServer();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const id = body?.storyId;
  const index = body?.index;
  // Practice screens ask for one learned syllable or word-bank word, never long free text.
  // Lesson lines, which a teacher may write, are held to one short Telugu line. The daily limit still applies.
  const say = typeof body?.say === "string" && (sayable(body.say) || lessonLine(body.say)) ? body.say : undefined;
  if (!say && (typeof id !== "string" || !/^[a-zA-Z0-9-]{1,80}$/.test(id) ||
      !Number.isInteger(index) || index < 0 || index >= 20))
    return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const text = say ?? await approvedSentence(client, user.id, id, index);
    if (!text || text.length > 500 || !/[\u0c05-\u0c39]/u.test(text))
      return Response.json({ error: "sentence_unavailable" }, { status: 404 });
    // Only a new synthesis costs credit; cached sentences are always served.
    const { audio, cached } = await sentenceAudio(text, sentenceStore(client, user.id), async (line, pace) => {
      if (!(await takeQuota(client, user.id, "voice"))) throw new LimitReached();
      return synthesizeSentence(line, pace);
    });
    return new Response(new Uint8Array(audio), {
      headers: {
        "Content-Type": "audio/wav", "Cache-Control": "private, no-store",
        "X-Audio-Cache": cached ? "hit" : "miss",
      },
    });
  } catch (e) {
    if (e instanceof LimitReached) return Response.json({ error: "daily_limit" }, { status: 429 });
    return Response.json({ error: "audio_unavailable" }, { status: 502 });
  }
}
