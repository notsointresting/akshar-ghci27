import type { StoryProvider } from "./types";

export const PROVIDERS = ["gemini", "openrouter", "groq"] as const;
export const DEFAULT_MODELS: Record<StoryProvider, string> = {
  gemini: "gemini-3.5-flash-lite",
  openrouter: "openrouter/free",
  groq: "openai/gpt-oss-120b",
};
export const KEY_FIELD = {
  gemini: "GEMINI_API_KEY", openrouter: "OPENROUTER_API_KEY", groq: "GROQ_API_KEY",
} as const;
export const MODEL_FIELD = {
  gemini: "GEMINI_MODEL", openrouter: "OPENROUTER_MODEL", groq: "GROQ_MODEL",
} as const;

export interface AdapterEnv {
  STORY_PROVIDER?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
}

export function isProvider(value: unknown): value is StoryProvider {
  return typeof value === "string" && PROVIDERS.includes(value as StoryProvider);
}

/** Only known text models with a documented free-tier route are configurable. */
export function validModel(provider: StoryProvider, model: string): boolean {
  if (provider === "openrouter")
    return model === "openrouter/free" || /^[a-zA-Z0-9._/-]{1,120}:free$/.test(model);
  if (provider === "gemini")
    return ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"].includes(model);
  return ["openai/gpt-oss-120b", "openai/gpt-oss-20b"].includes(model);
}

export function modelFor(provider: StoryProvider, settings: AdapterEnv): string {
  const model = settings[MODEL_FIELD[provider]]?.trim().replace(provider === "gemini" ? /^models\// : /^$/, "") ?? "";
  return validModel(provider, model) ? model : DEFAULT_MODELS[provider];
}

export const preferredProvider = (settings: AdapterEnv): StoryProvider =>
  isProvider(settings.STORY_PROVIDER) ? settings.STORY_PROVIDER : "openrouter";

export const providerReady = (provider: StoryProvider, settings: AdapterEnv) =>
  Boolean(settings[KEY_FIELD[provider]]?.trim());

/** Only copy known fields. An empty string is an explicit disable, not a missing override. */
export function effectiveSettings(env: AdapterEnv, stored: AdapterEnv): AdapterEnv {
  const next: AdapterEnv = {};
  for (const field of ["STORY_PROVIDER", ...Object.values(KEY_FIELD), ...Object.values(MODEL_FIELD)] as const) {
    const value = stored[field] ?? env[field];
    if (typeof value === "string") next[field] = value;
  }
  return next;
}

/** True when a request may spend one of the app's own keys (not only keys the teacher entered). */
export const usesServerKey = (server: AdapterEnv, effective: AdapterEnv) =>
  PROVIDERS.some((p) => providerReady(p, effective) && effective[KEY_FIELD[p]] === server[KEY_FIELD[p]]);

/** Only the teacher's own keys, or undefined when they entered none. Used once the daily limit is reached. */
export function withoutServerKeys(server: AdapterEnv, effective: AdapterEnv): AdapterEnv | undefined {
  const own = { ...effective };
  for (const p of PROVIDERS) if (own[KEY_FIELD[p]] === server[KEY_FIELD[p]]) own[KEY_FIELD[p]] = "";
  return PROVIDERS.some((p) => providerReady(p, own)) ? own : undefined;
}

export type ProviderPublic = { id: StoryProvider; model: string; configured: boolean; source: "session" | "environment" | "disabled" | "none" };
export interface PublicSettings {
  available: boolean;
  preferred: StoryProvider;
  providers: ProviderPublic[];
}

/** Never serialize a credential, even partially, to the browser. */
export function publicSettings(env: AdapterEnv, stored: AdapterEnv, available: boolean): PublicSettings {
  const effective = effectiveSettings(env, stored);
  return {
    available,
    preferred: preferredProvider(effective),
    providers: PROVIDERS.map((id) => ({
      id, model: modelFor(id, effective), configured: providerReady(id, effective),
      source: stored[KEY_FIELD[id]] !== undefined
        ? (providerReady(id, effective) ? "session" : "disabled")
        : providerReady(id, effective) ? "environment" : "none",
    })),
  };
}

/** The settings API accepts a validated patch; a missing field retains the previous value. */
export function validateSettingsPatch(value: unknown): AdapterEnv | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const patch: AdapterEnv = {};
  for (const [field, raw] of Object.entries(value)) {
    if (typeof raw !== "string") return undefined;
    const text = raw.trim();
    if (field === "STORY_PROVIDER") {
      if (!isProvider(text)) return undefined;
      patch.STORY_PROVIDER = text;
      continue;
    }
    const provider = PROVIDERS.find((p) => KEY_FIELD[p] === field || MODEL_FIELD[p] === field);
    if (!provider) return undefined;
    if (KEY_FIELD[provider] === field) {
      // Empty explicitly disables the provider (including an environment fallback).
      if (text && (text.length < 10 || text.length > 512 || /\s|[^\x21-\x7e]/.test(text))) return undefined;
      patch[KEY_FIELD[provider]] = text;
    } else {
      if (!validModel(provider, text)) return undefined;
      patch[MODEL_FIELD[provider]] = text;
    }
  }
  return Object.keys(patch).length ? patch : undefined;
}
