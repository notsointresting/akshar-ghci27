/** Sarvam Bulbul text-to-speech. Server only: the key never reaches the browser.
 *  Defaults: bulbul:v4-flash with a Telugu persona (kavitha_te_conversation). Persona ids change;
 *  an unknown speaker returns 400 with the live list. Pick the final voice in the Dec 20 bake-off. */
export const DEFAULT_TTS_MODEL = "bulbul:v4-flash";
export const DEFAULT_TTS_SPEAKER = "kavitha_te_conversation";

export async function synthesizeSentence(
  text: string,
  pace = 0.75,
  fetchImpl: typeof fetch = fetch,
): Promise<Uint8Array> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is required");
  const res = await fetchImpl("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    signal: AbortSignal.timeout(30_000),
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language_code: "te-IN",
      model: process.env.SARVAM_TTS_MODEL || DEFAULT_TTS_MODEL,
      speaker: process.env.SARVAM_SPEAKER || DEFAULT_TTS_SPEAKER,
      pace,
      enable_preprocessing: true,
    }),
  });
  if (!res.ok) throw new Error(`Sarvam TTS ${res.status}`);
  const data = await res.json();
  const b64 = data.audios?.[0];
  if (!b64) throw new Error("Sarvam TTS returned no audio");
  return new Uint8Array(Buffer.from(b64, "base64"));
}
