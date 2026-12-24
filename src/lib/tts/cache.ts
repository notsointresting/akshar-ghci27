import { createHash } from "node:crypto";

/**
 * Per-sentence TTS cache. A sentence is synthesized once, stored in Supabase Storage,
 * and reused within the same teacher account. Saves free-credit usage and keeps playback offline-able.
 *
 * Key = sha256(model | speaker | pace | normalized text). Same text + voice => same object path.
 * Bucket layout: tts/<model>/<speaker>/<hash>.wav. No child data ever enters a key or a path.
 */
export interface TtsStore {
  get(path: string): Promise<Uint8Array | null>;
  put(path: string, audio: Uint8Array, contentType: string): Promise<void>;
}

export interface TtsVoice {
  model: string;
  speaker: string;
  pace: number;
}

export const normalizeSentence = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

export function ttsPath(text: string, v: TtsVoice): string {
  const hash = createHash("sha256")
    .update([v.model, v.speaker, v.pace, normalizeSentence(text)].join("|"))
    .digest("hex")
    .slice(0, 40);
  return `tts/${v.model}/${v.speaker}/${hash}.wav`;
}

/** Returns audio for each sentence, calling synthesize only on cache misses. */
export async function audioForSentences(
  sentences: string[],
  voice: TtsVoice,
  store: TtsStore,
  synthesize: (text: string, pace: number) => Promise<Uint8Array>,
): Promise<{ path: string; cached: boolean; audio: Uint8Array }[]> {
  const out = [];
  for (const s of sentences) {
    const path = ttsPath(s, voice);
    const hit = await store.get(path);
    if (hit) {
      out.push({ path, cached: true, audio: hit });
      continue;
    }
    const audio = await synthesize(normalizeSentence(s), voice.pace);
    await store.put(path, audio, "audio/wav");
    out.push({ path, cached: false, audio });
  }
  return out;
}
