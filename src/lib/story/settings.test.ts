import { describe, expect, it, vi } from "vitest";
import { adapterFromEnv, providerFailure, ProviderHttpError } from "./adapters";
import { DEFAULT_MODELS, effectiveSettings, modelFor, publicSettings, validateSettingsPatch, withoutServerKeys } from "./settings";

const validReply = JSON.stringify({ title: "కమల", sentences: Array(5).fill("కమల కాల"), questions: Array(3).fill("కమల") });

describe("AI settings", () => {
  it("uses documented defaults and rejects paid OpenRouter overrides", () => {
    expect(modelFor("openrouter", {})).toBe(DEFAULT_MODELS.openrouter);
    expect(modelFor("openrouter", { OPENROUTER_MODEL: "paid/model" })).toBe("openrouter/free");
    expect(validateSettingsPatch({ OPENROUTER_MODEL: "paid/model" })).toBeUndefined();
    expect(validateSettingsPatch({ GROQ_MODEL: "unrecognized" })).toBeUndefined();
    expect(validateSettingsPatch({ UNKNOWN: "value" })).toBeUndefined();
  });
  it("retains untouched settings, supports disabling, and redacts every key", () => {
    const env = { GEMINI_API_KEY: "fake-gemini-key", GROQ_API_KEY: "fake-groq-key" };
    const stored = { GEMINI_API_KEY: "", OPENROUTER_API_KEY: "fake-openrouter-key" };
    expect(effectiveSettings(env, stored)).toEqual({ ...env, ...stored });
    expect(validateSettingsPatch({ GEMINI_API_KEY: "" })).toEqual({ GEMINI_API_KEY: "" });
    const view = publicSettings(env, stored, true);
    expect(view.providers.map((p) => [p.id, p.configured, p.source])).toEqual([
      ["gemini", false, "disabled"], ["openrouter", true, "session"], ["groq", true, "environment"],
    ]);
    expect(JSON.stringify(view)).not.toContain("fake-");
  });
  it("tries preferred Gemini, OpenRouter and finally Groq", async () => {
    const urls: string[] = [];
    const send = vi.fn(async (url: string | URL | Request) => {
      urls.push(String(url));
      if (!String(url).includes("api.groq.com")) return Response.json({}, { status: 429 });
      return Response.json({ choices: [{ message: { content: validReply } }] });
    });
    const adapter = adapterFromEnv({ STORY_PROVIDER: "gemini", GEMINI_API_KEY: "fake", OPENROUTER_API_KEY: "fake", GROQ_API_KEY: "fake" }, send);
    expect(await adapter.complete({ system: "s", user: "u" })).toBe(validReply);
    // A busy provider (429/503) gets one retry before the next one is tried (ported from akshara PR 6).
    expect(urls.map((url) => new URL(url).hostname)).toEqual([
      "generativelanguage.googleapis.com", "generativelanguage.googleapis.com",
      "openrouter.ai", "openrouter.ai", "api.groq.com",
    ]);
  }, 10_000);
  it("exposes only safe upstream failure codes", () => {
    expect(providerFailure(new ProviderHttpError("groq", 401))).toBe("invalid_credentials");
    expect(providerFailure(new Error("sensitive detail"))).toBe("network_or_provider_error");
  });
});

describe("after the daily limit", () => {
  const server = { GEMINI_API_KEY: "app-gemini", GROQ_API_KEY: "app-groq" };
  it("keeps only the keys the teacher entered", () => {
    const own = withoutServerKeys(server, { ...server, GEMINI_API_KEY: "my-own-key" });
    expect(own?.GEMINI_API_KEY).toBe("my-own-key");
    expect(own?.GROQ_API_KEY).toBe("");
  });
  it("leaves nothing when the teacher entered none", () => {
    expect(withoutServerKeys(server, { ...server })).toBeUndefined();
  });
});
