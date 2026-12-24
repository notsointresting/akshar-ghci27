import { describe, expect, it, vi, afterEach } from "vitest";
import { AI_TEST_COOKIE, sealSettings, unsealSettings, storyEnvironment } from "./session-settings";

const session = { userId: "teacher-a", accessToken: "mock-auth-session" };
const config = { GEMINI_API_KEY: "synthetic-key-for-tests", STORY_PROVIDER: "gemini" };
afterEach(() => vi.unstubAllEnvs());

describe("temporary AI settings", () => {
  it("keeps secrets encrypted and authenticates ciphertext", () => {
    const sealed = sealSettings(session, config);
    expect(sealed).not.toContain(config.GEMINI_API_KEY);
    expect(unsealSettings(session, sealed)).toEqual(config);
    expect(sealSettings(session, config)).not.toBe(sealed);
    expect(unsealSettings(session, (sealed[0] === "A" ? "B" : "A") + sealed.slice(1))).toEqual({});
  });
  it("cannot be opened by another account or a refreshed session token", () => {
    const sealed = sealSettings(session, config);
    expect(unsealSettings({ ...session, userId: "teacher-b" }, sealed)).toEqual({});
    expect(unsealSettings({ ...session, accessToken: "rotated-token" }, sealed)).toEqual({});
  });
  it("uses session overrides for generation, retaining env fallback", () => {
    vi.stubEnv("GEMINI_API_KEY", "synthetic-env-key");
    vi.stubEnv("GROQ_API_KEY", "synthetic-groq-key");
    const request = new Request("https://example.test/api/generate-story", {
      headers: { cookie: "unrelated=1; " + AI_TEST_COOKIE + "=" + sealSettings(session, config) },
    });
    expect(storyEnvironment(request, session)).toMatchObject({ ...config, GROQ_API_KEY: "synthetic-groq-key" });
    expect(storyEnvironment(request, { ...session, userId: "other" }).GEMINI_API_KEY).toBe("synthetic-env-key");
  });
});
