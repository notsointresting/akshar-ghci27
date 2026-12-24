import { afterEach, describe, expect, it, vi } from "vitest";
import { apTextbookOrder, learnedAtStep } from "../../../lib/engine";
import { POST } from "./route";

// No ready-made story by default, so the AI path is what gets tested.
const readyMade = vi.fn((): unknown => undefined);
vi.mock("../../../lib/story/ready-made", () => ({ readyMadeStory: () => readyMade() }));

// The real sentence-pool writer runs unless a test gives a story.
const composeStory = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/story/compose", async (original) => {
  const real = await original<typeof import("../../../lib/story/compose")>();
  composeStory.mockImplementation(real.composeStory);
  return { ...real, composeStory };
});

vi.mock("../../../lib/supabase/server", () => ({
  getTeacherAiSession: async () => ({ userId: "u1", accessToken: "t" }),
  supabaseServer: async () => ({}),
}));
const takeQuota = vi.fn(async () => true);
vi.mock("../../../lib/quota", () => ({ takeQuota: () => takeQuota() }));

const post = (step: number) => POST(new Request("http://x/api/generate-story", {
  method: "POST",
  body: JSON.stringify({ learnedParts: [...learnedAtStep(apTextbookOrder, step)], wordBank: ["బంతి"], theme: "బంతి" }),
}));

/** Only the Sarvam key is set, as on a deploy with no other provider. */
function sarvamOnly() {
  for (const name of ["GEMINI_API_KEY", "OPENROUTER_API_KEY", "GROQ_API_KEY"]) vi.stubEnv(name, "");
  vi.stubEnv("SARVAM_API_KEY", "test-key");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  takeQuota.mockClear();
  readyMade.mockReset();
});

describe("POST /api/generate-story with only Sarvam", () => {
  it("says there are too few letters, without spending quota", async () => {
    sarvamOnly();
    const res = await post(8);
    expect([res.status, (await res.json()).error]).toEqual([422, "too_few_letters"]);
    expect(takeQuota).not.toHaveBeenCalled();
  });

  it("gives the AI story even when a ready-made one fits", async () => {
    sarvamOnly();
    composeStory.mockResolvedValueOnce({ readable: true, provider: "sarvam" });
    readyMade.mockReturnValue({ readable: true, provider: "ready-made" });
    const res = await post(18);
    expect((await res.json()).provider).toBe("sarvam");
    expect(readyMade).not.toHaveBeenCalled();
  });

  it("falls back to a ready-made story when the AI fails or the limit is reached", async () => {
    sarvamOnly();
    readyMade.mockReturnValue({ readable: true, provider: "ready-made" });
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 500 }));
    const failed = await post(18);
    expect([failed.status, (await failed.json()).provider]).toEqual([200, "ready-made"]);
    takeQuota.mockResolvedValueOnce(false);
    const limited = await post(18);
    expect([limited.status, (await limited.json()).provider]).toEqual([200, "ready-made"]);
  });

  it("says the providers are busy when Sarvam fails", async () => {
    sarvamOnly();
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 500 }));
    const res = await post(18);
    expect([res.status, (await res.json()).error]).toEqual([503, "providers_busy"]);
  });
});
