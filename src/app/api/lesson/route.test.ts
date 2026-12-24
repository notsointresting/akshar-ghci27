import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const session = vi.fn(async (): Promise<unknown> => ({ userId: "u1", accessToken: "t" }));
vi.mock("../../../lib/supabase/server", () => ({ getTeacherAiSession: () => session(), supabaseServer: async () => ({}) }));
const takeQuota = vi.fn(async () => true);
vi.mock("../../../lib/quota", () => ({ takeQuota: () => takeQuota() }));

const parts = ["ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు"];
const lesson = { title: "పులి", parts, words: [["పులి", "tiger"]] };
const post = async (body: object) => {
  const res = await POST(new Request("http://x/api/lesson", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, body: await res.json() };
};
/** Gemini answers these replies in order. Returns the requests it got. */
function gemini(...replies: object[]) {
  const sent: { contents: { parts: { inlineData?: object; text?: string }[] }[]; generationConfig: object }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(replies[sent.length - 1]) }] } }] });
  }));
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  return sent;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  takeQuota.mockClear();
});

describe("POST /api/lesson", () => {
  it("reads the parts from page photos", async () => {
    const sent = gemini(lesson);
    expect(await post({ step: "parts", images: ["aGVsbG8="] })).toEqual({ status: 200, body: lesson });
    expect(sent[0].contents[0].parts[0]).toEqual({ inlineData: { mimeType: "image/jpeg", data: "aGVsbG8=" } });
  });
  it("asks for words the first group can read, and puts them before the others", async () => {
    const sent = gemini({ ...lesson, easy: [["గడ గడ", "sound: shivering, part 4"], ["పులి", "tiger, part 4"]] });
    const res = await post({ step: "parts", images: ["aGVsbG8="] });
    expect(res.body.words).toEqual([["గడ గడ", "sound: shivering, part 4"], ["పులి", "tiger, part 4"]]);
    expect(JSON.stringify(sent[0])).toContain("ONLY with these letters: త బ ల క జ ర ం");
  });
  it("refuses a reply that is not in Telugu", async () => {
    gemini({ ...lesson, title: "Telugu" });
    expect((await post({ step: "parts", images: ["aGVsbG8="] })).status).toBe(502);
  });
  it("says when a page cannot be read", async () => {
    gemini({ error: "unreadable" });
    expect(await post({ step: "parts", images: ["aGVsbG8="] })).toEqual({ status: 422, body: { error: "unreadable" } });
  });
  it("returns only lines the group can read", async () => {
    const line = ["గొర్రె పోయింది", "పులి దూకింది", "బాబు అరిచాడు", "నాయన నడిచాడు"];
    const picks = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, [2, 1]]));
    const sent = gemini({ parts: Array(5).fill(line) }, { picks });
    const res = await post({ step: "lines", lesson, group: "blue" });
    expect(res.body.lines).toEqual(Array(5).fill(["బాబు అరిచాడు.", "పులి దూకింది."]));
    expect(sent[0].generationConfig).toMatchObject({ thinkingConfig: { thinkingLevel: "high" } });
  });
  it("refuses strangers, bad requests and a spent limit before calling the model", async () => {
    const sent = gemini();
    session.mockResolvedValueOnce(null);
    expect((await post({ step: "parts", images: ["aGVsbG8="] })).status).toBe(401);
    for (const bad of [{}, { step: "parts", text: "short" }, { step: "parts", images: Array(5).fill("aGVsbG8=") }, { step: "parts", images: ["<svg>"] }, { step: "lines", lesson, group: "red" },
      { step: "lines", lesson: { ...lesson, parts: ["ఒకటి"] }, group: "blue" }])
      expect((await post(bad)).status).toBe(400);
    expect(takeQuota).not.toHaveBeenCalled();
    takeQuota.mockResolvedValueOnce(false);
    expect((await post({ step: "parts", images: ["aGVsbG8="] })).status).toBe(429);
    expect(sent).toHaveLength(0);
  });
});
