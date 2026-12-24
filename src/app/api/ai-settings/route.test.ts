import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { teacher } = vi.hoisted(() => ({ teacher: vi.fn() }));
vi.mock("../../../lib/supabase/server", () => ({ getTeacherAiSession: teacher }));
import { GET, POST } from "./route";
import { sealSettings, AI_TEST_COOKIE } from "../../../lib/story/session-settings";
const session = { userId: "teacher-a", accessToken: "synthetic-session-token-a" };
const origin = "https://example.test";
const fakeKey = "fake-secret-placeholder";
const savedCookie = AI_TEST_COOKIE + "=" + sealSettings(session, { GEMINI_API_KEY: fakeKey });
const request = (body: unknown, site = origin, cookie = savedCookie) => new Request(origin + "/api/ai-settings", {
  method: "POST", headers: { origin: site, "content-type": "application/json", cookie }, body: JSON.stringify(body),
});
const get = (cookie = savedCookie) => new Request(origin + "/api/ai-settings", { headers: { cookie } });
beforeEach(() => {
  vi.resetAllMocks();
  teacher.mockResolvedValue(session);
  vi.stubEnv("GEMINI_API_KEY", "");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("AI settings route", () => {
  it("rejects signed-out callers, allows every authenticated teacher", async () => {
    teacher.mockResolvedValueOnce(null);
    expect((await GET(get())).status).toBe(401);
    teacher.mockResolvedValueOnce({ userId: "teacher-b", accessToken: "different-session-token" });
    const res = await GET(get());
    expect(res.status).toBe(200);
    expect((await res.json()).providers.find((p: { id: string }) => p.id === "gemini").configured).toBe(false);
  });
  it("returns only redacted no-store settings", async () => {
    const res = await GET(get());
    expect(res.headers.get("cache-control")).toContain("no-store");
    const body = await res.text();
    expect(body).not.toContain(fakeKey);
    expect(JSON.parse(body).providers.find((p: { id: string }) => p.id === "gemini").source).toBe("session");
  });
  it("rejects cross-origin settings and invalid fields", async () => {
    expect((await POST(request({ action: "save", patch: { STORY_PROVIDER: "groq" } }, "https://evil.test"))).status).toBe(400);
    expect((await POST(request({ action: "save", patch: { arbitrary: "field" } }))).status).toBe(400);
  });
  it("accepts the public host when Next normalizes the listening URL", async () => {
    const res = await POST(new Request("http://localhost:3000/api/ai-settings", {
      method: "POST", headers: { host: "example.test", "x-forwarded-proto": "https", origin, "content-type": "application/json" },
      body: JSON.stringify({ action: "save", patch: { STORY_PROVIDER: "groq" } }),
    }));
    expect(res.status).toBe(200);
  });
  it("saves validated settings in an encrypted HttpOnly cookie without returning keys", async () => {
    const res = await POST(request({ action: "save", patch: { GROQ_API_KEY: "fake-replacement-key" } }));
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).not.toContain("fake-");
    expect(await res.text()).not.toContain("fake-");
    const updated = await GET(get(cookie.split(";")[0]));
    expect((await updated.json()).providers.filter((p: { source: string }) => p.source === "session").map((p: { id: string }) => p.id)).toEqual(["gemini", "groq"]);
  });
  it("tests saved connection using user's key and a synthetic prompt", async () => {
    const send = vi.fn<typeof fetch>(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
    vi.stubGlobal("fetch", send);
    expect(await (await POST(request({ action: "test", provider: "gemini" }))).json()).toEqual({ ok: true });
    expect(new Headers(send.mock.calls[0][1]?.headers).get("x-goog-api-key")).toBe(fakeKey);
  });
  it("clears the session configuration", async () => {
    const res = await POST(request({ action: "clear" }));
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await res.json()).providers.find((p: { id: string }) => p.id === "gemini").source).toBe("none");
  });
});
