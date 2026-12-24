import { parseStory, StoryParseError } from "./parse";
import { DEFAULT_MODELS, modelFor, preferredProvider, providerReady, PROVIDERS, type AdapterEnv } from "./settings";
import type { ModelAdapter, ModelPrompt, StoryProvider } from "./types";

export type { AdapterEnv } from "./settings";
type Fetch = typeof fetch;
export class StoryConfigurationError extends Error {}
export class ProviderHttpError extends Error {
  constructor(public readonly provider: StoryProvider | "sarvam", public readonly status: number) {
    super(`${provider} HTTP ${status}`);
  }
}

/** Do not surface or log arbitrary upstream response bodies or exception messages. */
export function providerFailure(error: unknown): string {
  if (error instanceof ProviderHttpError) {
    if ([401, 403].includes(error.status)) return "invalid_credentials";
    if (error.status === 429) return "rate_limit";
    if (error.status === 404) return "model_not_found";
    if (error.status === 402) return "billing";
    return `http_${error.status}`;
  }
  if (error instanceof StoryConfigurationError) return "not_configured";
  if (error instanceof StoryParseError || error instanceof SyntaxError) return "invalid_response";
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "timeout";
  return "network_or_provider_error";
}

function textReply(value: unknown, provider: string): string {
  if (typeof value !== "string" || !value.trim())
    throw new StoryParseError(`${provider} returned no story text`);
  return value;
}

const QUICK_REFUSAL_MS = 5_000;

/** Free tiers answer 429/503 when busy. Wait briefly and try once more before falling back,
 *  but only after a quick refusal: a slow one has no time to spare for the next provider. */
export async function retryBusy(send: () => Promise<Response>, waitMs = 1500): Promise<Response> {
  const started = Date.now();
  const res = await send();
  if ((res.status !== 429 && res.status !== 503) || Date.now() - started > QUICK_REFUSAL_MS) return res;
  await new Promise((r) => setTimeout(r, waitMs));
  return send();
}

/** OpenAI-compatible inference, limited to a fixed provider endpoint. */
function chatAdapter(
  provider: "openrouter" | "groq", url: string, key: string | undefined,
  model: string, fetchImpl: Fetch,
): ModelAdapter {
  return {
    name: `${provider}:${model}`,
    async complete({ system, user }: ModelPrompt) {
      if (!key?.trim()) throw new StoryConfigurationError(`${provider} API key is required`);
      const body = { model, messages: [
        { role: "system", content: system }, { role: "user", content: user },
      ], temperature: 0.7 };
      const send = (jsonMode: boolean) => fetchImpl(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, ...(jsonMode && { response_format: { type: "json_object" } }) }),
      });
      let res = await retryBusy(() => send(true));
      if (res.status === 400 || res.status === 422) {
        const rejected = await res.json().catch(() => null);
        const detail = rejected?.error?.message;
        if (typeof detail === "string" && /response.format|json.object|structured.output/i.test(detail))
          res = await send(false);
      }
      if (!res.ok) throw new ProviderHttpError(provider, res.status);
      const data = await res.json();
      return textReply(data.choices?.[0]?.message?.content, provider);
    },
  };
}

/** The free router works even when only the API key was configured. */
export function openRouterAdapter(env: AdapterEnv, fetchImpl: Fetch = fetch): ModelAdapter {
  return chatAdapter("openrouter", "https://openrouter.ai/api/v1/chat/completions",
    env.OPENROUTER_API_KEY, modelFor("openrouter", env), fetchImpl);
}

/** GroqCloud OpenAI-compatible chat completions. Use an account on its Free plan. */
export function groqAdapter(env: AdapterEnv, fetchImpl: Fetch = fetch): ModelAdapter {
  return chatAdapter("groq", "https://api.groq.com/openai/v1/chat/completions",
    env.GROQ_API_KEY, modelFor("groq", env), fetchImpl);
}

const GEMINI_SPARE = "gemini-3.1-flash-lite";

/** Gemini free tier: use a concrete Flash-Lite model; retry an obsolete alias once. */
export function geminiAdapter(env: AdapterEnv, fetchImpl: Fetch = fetch): ModelAdapter {
  const model = modelFor("gemini", env);
  return {
    name: `gemini:${model}`,
    async complete({ system, user, images = [], thinking }: ModelPrompt) {
      if (!env.GEMINI_API_KEY?.trim()) throw new StoryConfigurationError("Gemini API key is required");
      const send = (selected: string) => fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${selected}:generateContent`,
        {
          method: "POST",
          headers: { "x-goog-api-key": env.GEMINI_API_KEY!.trim(), "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [
              ...images.map((data) => ({ inlineData: { mimeType: "image/jpeg", data } })), { text: user },
            ] }],
            generationConfig: {
              responseMimeType: "application/json", temperature: 0.7,
              ...(thinking && { thinkingConfig: { thinkingLevel: thinking } }),
            },
          }),
        },
      );
      const started = Date.now();
      let res = await retryBusy(() => send(model));
      if (res.status === 404 && model !== DEFAULT_MODELS.gemini) res = await send(DEFAULT_MODELS.gemini);
      // One model can be overloaded while another answers.
      if (res.status === 503 && Date.now() - started <= QUICK_REFUSAL_MS) res = await send(model === GEMINI_SPARE ? DEFAULT_MODELS.gemini : GEMINI_SPARE);
      if (!res.ok) throw new ProviderHttpError("gemini", res.status);
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts;
      const answer = Array.isArray(parts)
        ? parts.filter((p) => p && p.thought !== true && typeof p.text === "string")
          .map((p) => p.text).join("")
        : "";
      return textReply(answer, "Gemini");
    },
  };
}

/** For slow work with minutes to spare: waits and asks again when the free tier is busy. */
export function patientAdapter(adapter: ModelAdapter, waits = [5_000, 15_000]): ModelAdapter {
  return {
    name: adapter.name,
    async complete(prompt) {
      for (const wait of waits) {
        try {
          return await adapter.complete(prompt);
        } catch (e) {
          if (!(e instanceof ProviderHttpError) || ![429, 503].includes(e.status)) throw e;
          await new Promise((r) => setTimeout(r, wait));
        }
      }
      return adapter.complete(prompt);
    },
  };
}

/** Sarvam's own chat model, used by the sentence-pool writer (compose.ts). Spends signup credit. */
export function sarvamAdapter(key: string, fetchImpl: Fetch = fetch, waitMs = 1500): ModelAdapter {
  return {
    name: `sarvam:${SARVAM_STORY_MODEL}`,
    async complete({ system, user, temperature = 0.7 }: ModelPrompt) {
      const send = () => fetchImpl("https://api.sarvam.ai/v1/chat/completions", {
        method: "POST",
        headers: { "api-subscription-key": key.trim(), "Content-Type": "application/json" },
        // Reasoning costs several times more here and often leaves the answer empty.
        body: JSON.stringify({
          model: SARVAM_STORY_MODEL, reasoning_effort: null, max_tokens: 1500, temperature,
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
        }),
      });
      let res = await send();
      // One story makes several calls at once, which can trip the free tier's rate limit.
      for (let i = 1; i <= 3 && res.status === 429; i++) {
        await new Promise((r) => setTimeout(r, waitMs * i));
        res = await send();
      }
      if (!res.ok) throw new ProviderHttpError("sarvam", res.status);
      const data = await res.json();
      return textReply(data.choices?.[0]?.message?.content, "Sarvam");
    },
  };
}
export const SARVAM_STORY_MODEL = "sarvam-105b";

export function mockAdapter(replies: string[], name = "mock"): ModelAdapter & { calls: ModelPrompt[] } {
  const calls: ModelPrompt[] = [];
  return {
    name, calls,
    async complete(prompt) {
      calls.push(prompt);
      return replies[Math.min(calls.length - 1, replies.length - 1)];
    },
  };
}

export function fallbackAdapter(adapters: ModelAdapter[], validate?: (reply: string) => unknown): ModelAdapter {
  let preferred = adapters;
  return {
    name: adapters.map((a) => a.name).join(" > ") || "unconfigured",
    async complete(prompt) {
      let last: unknown = new StoryConfigurationError("Story model settings are required");
      for (const a of preferred) {
        try {
          const reply = await a.complete(prompt);
          validate?.(reply);
          // Once a provider responds correctly, use it first for repair rounds.
          preferred = [a, ...preferred.filter((other) => other !== a)];
          return reply;
        } catch (e) {
          last = e;
          console.error(`[story] ${a.name.split(":")[0]} failed: ${providerFailure(e)}`);
        }
      }
      throw last;
    },
  };
}

export function adapterForProvider(provider: StoryProvider, env: AdapterEnv, fetchImpl: Fetch = fetch): ModelAdapter {
  if (provider === "gemini") return geminiAdapter(env, fetchImpl);
  if (provider === "groq") return groqAdapter(env, fetchImpl);
  return openRouterAdapter(env, fetchImpl);
}

/** Free models often need more than 18 s. Three providers at PER_CALL_MS each fit in TOTAL_MS,
 *  which stays inside the route's maxDuration and the browser's own timeout. */
const PER_CALL_MS = 30_000;
const TOTAL_MS = 100_000;

/** One global request deadline, with independent per-provider limits. */
export function adapterFromEnv(
  env: AdapterEnv = process.env as AdapterEnv,
  fetchImpl: Fetch = fetch,
  validate: (reply: string) => unknown = parseStory,
  deadlineMs = TOTAL_MS,
): ModelAdapter {
  const deadline = AbortSignal.timeout(deadlineMs);
  const boundedFetch: Fetch = (input, init) => fetchImpl(input, {
    ...init,
    signal: AbortSignal.any([deadline, AbortSignal.timeout(PER_CALL_MS), ...(init?.signal ? [init.signal] : [])]),
  });
  const first = preferredProvider(env);
  const order = [first, ...PROVIDERS.filter((p) => p !== first)];
  return fallbackAdapter(order.filter((p) => providerReady(p, env))
    .map((p) => adapterForProvider(p, env, boundedFetch)), validate);
}
