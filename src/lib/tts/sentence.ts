import type { SupabaseClient } from "@supabase/supabase-js";
import { getSample } from "../sample/data";
import type { Database } from "../supabase/database.types";
import { audioForSentences, type TtsStore } from "./cache";
import { DEFAULT_TTS_MODEL, DEFAULT_TTS_SPEAKER, synthesizeSentence } from "./sarvam";

type Client = SupabaseClient<Database>;

export function sentenceStore(client: Client, teacher: string): TtsStore {
  const bucket = client.storage.from("story-audio");
  return {
    async get(path) {
      const { data } = await bucket.download(`${teacher}/${path}`);
      return data ? new Uint8Array(await data.arrayBuffer()) : null;
    },
    async put(path, audio, contentType) {
      // A duplicate upload or pending Storage policy need not prevent local playback.
      await bucket.upload(`${teacher}/${path}`, audio, { contentType, upsert: false });
    },
  };
}

/** Only resolve approved story references or the fixed demo scripts. Never accept raw speech input. */
export async function approvedSentence(client: Client, teacher: string, id: string, index: number) {
  const demo = getSample(id);
  if (demo) return (demo.repaired ?? demo).sentences[index];
  const { data, error } = await client.from("stories").select("sentences")
    .eq("teacher_id", teacher).eq("status", "approved").eq("client_ref", id).maybeSingle();
  if (error) return undefined;
  return data?.sentences[index];
}

export async function sentenceAudio(text: string, store: TtsStore, synthesize = synthesizeSentence) {
  const voice = {
    model: process.env.SARVAM_TTS_MODEL || DEFAULT_TTS_MODEL,
    speaker: process.env.SARVAM_SPEAKER || DEFAULT_TTS_SPEAKER,
    pace: 1,
  };
  const [result] = await audioForSentences([text], voice, store, synthesize);
  return result;
}
