import { describe, expect, it, vi } from "vitest";
import { checkWord, seedWordBank } from "../engine";
import { GROUPS, SAMPLE_STORIES } from "../sample/data";
import { checkedDraft, manualDraft, requestDraft, storyRequest } from "./make";

const req = storyRequest(GROUPS[0], "animals");
const story = { ...SAMPLE_STORIES[1], questions: Array(3).fill(SAMPLE_STORIES[1].sentences[1]) };

describe("Make", () => {
  it("imports a checked manual draft but rejects malformed or unreadable stories", () => {
    expect(manualDraft(JSON.stringify(story), req, "A", "manual")).toEqual({ ...story, id: "manual", groupId: "A", theme: "animals" });
    expect(() => manualDraft("plain text", req, "A", "x")).toThrow();
    expect(() => manualDraft(JSON.stringify({ ...story, title: "డబ్బా" }), req, "A", "x")).toThrow("not_readable");
  });
  it.each(GROUPS)("uses only decodable seed words for $id", (group) => {
    const input = storyRequest(group, "home");
    expect(Object.keys(input).sort()).toEqual(["learnedParts", "theme", "wordBank"]);
    expect(input.wordBank.length).toBeGreaterThan(0);
    for (const w of input.wordBank) {
      expect(seedWordBank.words.some((e) => e.text === w && !e.heart)).toBe(true);
      expect(checkWord(w, new Set(input.learnedParts)).ok).toBe(true);
    }
  });

  it("posts to the app API and keeps the local id, group and theme", async () => {
    const mock = vi.fn(async () => Response.json({ readable: true, story }));
    const draft = await requestDraft(req, "A", "local", mock);
    expect(mock).toHaveBeenCalledWith("/api/generate-story", expect.objectContaining({
      method: "POST", body: JSON.stringify(req),
    }));
    expect(draft).toEqual({ ...story, id: "local", groupId: "A", theme: "animals" });
  });

  it("rejects unlearned titles, empty lines, unlearned questions and false verdicts", () => {
    for (const change of [{ title: "డబ్బా" }, { sentences: Array(5).fill(".") },
      { questions: ["డబ్బా", "కమల", "కమల"] }, { questions: [] }])
      expect(() => checkedDraft({ readable: true, story: { ...story, ...change } }, req, "A", "x")).toThrow();
    expect(() => checkedDraft({ readable: false, story }, req, "A", "x")).toThrow();
  });

  it.each([
    [401, "unauthorized", "unauthorized"],
    [400, "bad_request", "bad_request"],
    [422, "not_readable", "not_readable"],
    [422, "too_few_letters", "too_few_letters"],
    [503, "model_not_configured", "model_not_configured"],
    [503, "private detail", "generation_failed"],
    [429, "daily_limit", "daily_limit"],
    [503, "providers_busy", "providers_busy"],
  ] as const)("maps response %s / %s to %s", async (status, error, code) => {
    const mock = async () => Response.json({ error }, { status });
    await expect(requestDraft(req, "A", "x", mock)).rejects.toMatchObject({ code });
  });

  it("rejects a successful HTTP response containing an unreadable story", async () => {
    const mock = async () => Response.json({ readable: false, story });
    await expect(requestDraft(req, "A", "x", mock)).rejects.toMatchObject({ code: "not_readable" });
  });

  it("does not surface provider error details", async () => {
    const mock = async () => Response.json({ detail: "private" }, { status: 502 });
    await expect(requestDraft(req, "A", "x", mock)).rejects.toThrow("generation_failed");
  });
});
