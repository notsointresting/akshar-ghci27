import { describe, expect, it, vi } from "vitest";
import { checkStory, checkWord } from "../engine";
import { audioForSentences, ttsPath } from "../tts/cache";
import { adapterFromEnv, geminiAdapter, mockAdapter, openRouterAdapter, retryBusy, StoryConfigurationError } from "./adapters";
import { fillFromWordBank } from "./fill";
import { summarize, runBakeoff } from "./bakeoff";
import { generateChecked } from "./loop";
import { parseStory } from "./parse";
import { buildPrompt } from "./prompt";
import type { StoryRequest } from "./types";

const checker = { checkStory, checkWord };
const req: StoryRequest = {
  theme: "farm",
  learnedParts: ["C:క", "C:మ", "C:ల", "V:అ", "S:ా"],
  wordBank: ["కమల", "కాలా"],
};
const mk = (sentences: string[], q = ["కమల", "కాల", "కమ"], title = "కమల") =>
  JSON.stringify({ title, sentences, questions: q });
const good = mk(["కమల కాల", "కమ కమల", "అల కాల", "కమల అల", "కాల కమ"]);
const bad = mk(["కమల కీ", "కమ కమల", "అల కాల", "కమల అల", "కాల కమ"]); // కీ unlearned

describe("parseStory", () => {
  it("accepts fenced JSON with prose around it", () => {
    expect(parseStory("Here:\n```json\n" + good + "\n```").sentences).toHaveLength(5);
  });
  it("rejects non-string and punctuation-only lines", () => {
    expect(() => parseStory(JSON.stringify({ title: "కమల", sentences: ["కమల", {}, "కమల", "కమల", "కమల"], questions: ["కమల", "కమల", "కమల"] }))).toThrow();
    expect(() => parseStory(mk(["కమల", ".", "కమల", "కమల", "కమల"]))).toThrow(/Telugu text/);
  });
  it("rejects wrong counts and junk", () => {
    expect(() => parseStory("no json")).toThrow();
    expect(() => parseStory(mk(["కమల"]))).toThrow(/5 to 8/);
    expect(() => parseStory(mk(["a", "b", "c", "d", "e"], ["x"]))).toThrow(/3 questions/);
  });
});

describe("prompt", () => {
  it("shows letters, bans vattus when none learned, includes repair notes", () => {
    const p = buildPrompt({ ...req, repairNotes: "కీ (not allowed: ీ)" });
    expect(p.user).toContain("consonants: క మ ల");
    expect(p.user).toContain("NOT allowed");
    expect(p.user).toContain("కీ");
    expect(p.system).toContain("Never use the name of a real child");
  });
});

describe("generateChecked", () => {
  it("passes in round 1 when the model is clean", async () => {
    const r = await generateChecked(req, { adapter: mockAdapter([good]), checker });
    expect(r.rounds).toBe(1);
    expect(r.readable).toBe(true);
    expect(r.usedWordBankFill).toBe(false);
  });
  it("repairs on round 2 and sends the exact bad word back", async () => {
    const a = mockAdapter([bad, good]);
    const r = await generateChecked(req, { adapter: a, checker });
    expect(r.rounds).toBe(2);
    expect(a.calls[1].user).toContain("కీ");
    expect(r.history[0].badWords).toEqual(["కీ"]);
  });
  it("survives a malformed reply", async () => {
    const r = await generateChecked(req, { adapter: mockAdapter(["oops", good]), checker });
    expect(r.rounds).toBe(2);
    expect(r.history[0].error).toBeTruthy();
  });
  it("flags unreadable questions and repairs them", async () => {
    const badQ = mk(["కమల కాల", "కమ కమల", "అల కాల", "కమల అల", "కాల కమ"], ["కమల", "కీ", "కమ"]);
    const r = await generateChecked(req, { adapter: mockAdapter([badQ, good]), checker });
    expect(r.rounds).toBe(2);
  });
  it("falls back to word-bank swap after 3 failed rounds", async () => {
    const r = await generateChecked(req, { adapter: mockAdapter([bad]), checker });
    expect(r.rounds).toBe(3);
    expect(r.usedWordBankFill).toBe(true);
    expect(r.readable).toBe(true);
    expect(r.swapped[0].from).toBe("కీ");
    expect(r.story.sentences.join(" ")).not.toContain("కీ");
  });
  it("preserves the best draft if a later repair call fails", async () => {
    let calls = 0;
    const adapter = {
      name: "rate limited",
      async complete() {
        if (++calls === 1) return bad;
        throw new Error("OpenRouter 429");
      },
    };
    const r = await generateChecked(req, { adapter, checker });
    expect(r).toMatchObject({ rounds: 2, readable: true, usedWordBankFill: true });
    expect(r.history[1].error).toBe("provider_failed");
    expect(r.story.sentences.join(" ")).not.toContain("కీ");
  });
  it("allows heart words as-is", async () => {
    const heart = mk(["కమల కీ", "కమ కమల", "అల కాల", "కమల అల", "కాల కమ"]);
    const r = await generateChecked({ ...req, heartWords: ["కీ"] }, { adapter: mockAdapter([heart]), checker });
    expect(r.rounds).toBe(1);
    expect(r.readable).toBe(true);
  });
  it("throws if the bank has no readable word", async () => {
    await expect(
      generateChecked({ ...req, wordBank: ["కీ"] }, { adapter: mockAdapter([bad]), checker }),
    ).rejects.toThrow(/no readable word/);
  });
  it("throws when every reply is unparseable", async () => {
    await expect(generateChecked(req, { adapter: mockAdapter(["x"]), checker })).rejects.toThrow();
  });
});

describe("ported from akshara PR 6", () => {
  it("rejects a story the swap mostly rewrote", async () => {
    const salad = mk(["కీ కీ", "కీ కీ", "కీ కీ", "కీ కీ", "కీ కీ"]);
    const r = await generateChecked(req, { adapter: mockAdapter([salad]), checker });
    expect(r.tooManySwaps).toBe(true);
    expect(r.readable).toBe(false);
  });
  it("keeps punctuation and punctuated heart words when swapping", () => {
    const story = { title: "కమల", sentences: ["ఉంది. కీ."], questions: ["కమల", "కాల", "కమ"] };
    const r = fillFromWordBank(story, ["కమల"], new Set(req.learnedParts) as never, checker, new Set(["ఉంది"]));
    expect(r.story.sentences[0]).toBe("ఉంది. కమల.");
    expect(r.swapped).toEqual([{ from: "కీ", to: "కమల" }]);
  });
  it("swaps out digits and emoji instead of leaving them unreadable", () => {
    const story = { title: "కమల", sentences: ["5 కమల😊."], questions: ["కమల"] };
    const r = fillFromWordBank(story, ["కమల"], new Set(req.learnedParts) as never, checker);
    expect(r.story.sentences[0]).toBe("కమల కమల.");
  });
  it("retries a busy free tier once", async () => {
    const replies = [new Response("busy", { status: 503 }), new Response("ok")];
    const res = await retryBusy(async () => replies.shift()!, 1);
    expect(await res.text()).toBe("ok");
    expect(replies).toHaveLength(0);
  });
});

describe("adapters", () => {
  const okFetch = (body: unknown) => (async () => ({ ok: true, json: async () => body })) as unknown as typeof fetch;
  it("openrouter and gemini parse their response shapes", async () => {
    const or = openRouterAdapter({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m:free" }, okFetch({ choices: [{ message: { content: "hi" } }] }));
    expect(await or.complete({ system: "s", user: "u" })).toBe("hi");
    const ge = geminiAdapter({ GEMINI_API_KEY: "k" }, okFetch({ candidates: [{ content: { parts: [{ text: "yo" }] } }] }));
    expect(await ge.complete({ system: "s", user: "u" })).toBe("yo");
  });
  it("retries the selected free model without unsupported JSON mode", async () => {
    const bodies: Record<string, unknown>[] = [];
    const f = (async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      bodies.push(body);
      return body.response_format
        ? Response.json({ error: { message: "response_format is not supported" } }, { status: 400 })
        : Response.json({ choices: [{ message: { content: good } }] });
    }) as unknown as typeof fetch;
    const env = { OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m:free" };
    expect(await adapterFromEnv(env, f).complete({ system: "s", user: "u" })).toBe(good);
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).not.toHaveProperty("response_format");
    expect(bodies[1].model).toBe("m:free");
  });
  it("accepts a full Gemini model resource name", async () => {
    const urls: string[] = [];
    const f = (async (url: string) => {
      urls.push(url);
      return Response.json({ candidates: [{ content: { parts: [{ text: good }] } }] });
    }) as unknown as typeof fetch;
    await adapterFromEnv({ GEMINI_API_KEY: "k", GEMINI_MODEL: "models/gemini-flash-latest" }, f)
      .complete({ system: "s", user: "u" });
    expect(urls[0]).toContain("/models/gemini-flash-latest:generateContent");
    expect(urls[0]).not.toContain("/models/models/");
  });
  it("fails clearly without keys", async () => {
    await expect(openRouterAdapter({}).complete({ system: "", user: "" })).rejects.toThrow(/required/);
  });
  it("uses the free router when OpenRouter has only a key", async () => {
    const urls: string[] = [];
    const f = (async (url: string) => (urls.push(url), {
      ok: true, json: async () => ({ choices: [{ message: { content: good } }] }),
    })) as unknown as typeof fetch;
    const a = adapterFromEnv({ OPENROUTER_API_KEY: "k", GEMINI_API_KEY: "g" }, f);
    expect(await a.complete({ system: "s", user: "u" })).toBe(good);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("openrouter");
  });
  it("falls back to the other provider when the first one fails", async () => {
    const f = (async (url: string) => url.includes("openrouter")
      ? { ok: false, status: 429, json: async () => ({}) }
      : { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: good }] } }] }) }) as unknown as typeof fetch;
    const env = { OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m:free", GEMINI_API_KEY: "g" };
    expect(await adapterFromEnv(env, f).complete({ system: "s", user: "u" })).toBe(good);
  });
  it.each(["", "not JSON", mk(["కమల", ".", "కమల", "కమల", "కమల"])])("uses backup when the first reply is unusable: %s", async (reply) => {
    const urls: string[] = [];
    const f = (async (url: string) => {
      urls.push(url);
      return { ok: true, json: async () => url.includes("openrouter")
        ? { choices: [{ message: { content: reply } }] }
        : { candidates: [{ content: { parts: [{ text: "internal thought", thought: true }, { text: good.slice(0, 10) }, { text: good.slice(10) }] } }] } };
    }) as unknown as typeof fetch;
    const env = { OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "m:free", GEMINI_API_KEY: "g" };
    expect(await adapterFromEnv(env, f).complete({ system: "s", user: "u" })).toBe(good);
    expect(urls).toHaveLength(2);
  });
  it("still fails clearly when nothing is configured", async () => {
    await expect(adapterFromEnv({}).complete({ system: "", user: "" })).rejects.toThrow(/required/);
    await expect(adapterFromEnv({}).complete({ system: "", user: "" })).rejects.toBeInstanceOf(StoryConfigurationError);
  });
});

describe("bakeoff", () => {
  it("scores adapters", async () => {
    const rows = await runBakeoff([mockAdapter([bad, good]), mockAdapter([good], "b")], [{ id: "t", req }], 2);
    const s = summarize(rows);
    expect(s).toHaveLength(2);
    expect(s[1].readableNoFill).toBe(1);
  });
});

describe("tts cache", () => {
  const voice = { model: "bulbul:v4-flash", speaker: "s", pace: 0.75 };
  it("keys are stable and voice specific", () => {
    expect(ttsPath("కమల  కాల", voice)).toBe(ttsPath("కమల కాల ", voice));
    expect(ttsPath("కమల", voice)).not.toBe(ttsPath("కమల", { ...voice, pace: 1 }));
  });
  it("synthesizes only on a miss", async () => {
    const mem = new Map<string, Uint8Array>();
    const store = { get: async (p: string) => mem.get(p) ?? null, put: async (p: string, a: Uint8Array) => void mem.set(p, a) };
    let calls = 0;
    const synth = async () => (calls++, new Uint8Array([1]));
    await audioForSentences(["కమల", "కాల"], voice, store, synth);
    const again = await audioForSentences(["కమల", "కాల"], voice, store, synth);
    expect(calls).toBe(2);
    expect(again.every((x) => x.cached)).toBe(true);
  });
});

describe("busy providers", () => {
  it("does not retry a slow refusal", async () => {
    vi.useFakeTimers();
    const send = vi.fn(async () => {
      vi.advanceTimersByTime(6_000);
      return new Response(null, { status: 503 });
    });
    expect((await retryBusy(send, 0)).status).toBe(503);
    expect(send).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("tries the spare Gemini model when one is overloaded", async () => {
    const urls: string[] = [];
    const send: typeof fetch = async (url) => {
      urls.push(String(url));
      return urls.length < 3
        ? new Response(null, { status: 503 })
        : Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] });
    };
    expect(await geminiAdapter({ GEMINI_API_KEY: "placeholder" }, send).complete({ system: "s", user: "u" })).toBe("ok");
    expect(urls[2]).toContain("gemini-3.1-flash-lite");
  });
});
