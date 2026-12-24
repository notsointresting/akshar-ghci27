import { describe, expect, it, vi } from "vitest";
import { approvedSentence, sentenceAudio, sentenceStore } from "./sentence";

function fixture() {
  const files = new Map<string, Uint8Array>();
  const bucket = {
    download: async (name: string) => ({ data: files.get(name) ? new Blob([new Uint8Array(files.get(name)!)]): null }),
    upload: async (name: string, audio: Uint8Array) => { files.set(name, audio); },
  };
  const eq = vi.fn().mockReturnThis();
  const client = {
    storage: { from: () => bucket },
    from: () => ({ select: () => ({ eq, maybeSingle: async () => ({ data: null }) }) }),
  } as unknown as Parameters<typeof sentenceStore>[0];
  return { client, files, eq };
}

describe("per-sentence read-aloud", () => {
  it("resolves approved stories with a teacher filter and never speaks arbitrary input", async () => {
    const { client, eq } = fixture();
    expect(await approvedSentence(client, "teacher", "missing", 0)).toBeUndefined();
    expect(eq).toHaveBeenCalledWith("status", "approved");
    expect(eq).toHaveBeenCalledWith("teacher_id", "teacher");
    expect(await approvedSentence(client, "teacher", "ravi-dabba", 1)).toBe("డబ్బా తెచ్చాడు.");
    expect(await approvedSentence(client, "teacher", "ravi-dabba", 20)).toBeUndefined();
  });

  it("calls mocked Sarvam once per sentence, reuses the teacher's cache and isolates accounts", async () => {
    const { client, files } = fixture();
    const synth = vi.fn(async () => new Uint8Array([10, 20]));
    const store = sentenceStore(client, "teacher");
    const text = "డబ్బా తెచ్చాడు.";
    const first = await sentenceAudio(text, store, synth);
    expect(first.cached).toBe(false);
    expect([...files.keys()]).toEqual(["teacher/" + first.path]);
    expect(first.path).not.toContain(text);
    expect(await sentenceAudio(text, store, synth)).toMatchObject({ audio: first.audio, cached: true });
    expect(synth).toHaveBeenCalledTimes(1);
    await sentenceAudio(text, sentenceStore(client, "other"), synth);
    expect(synth).toHaveBeenCalledTimes(2);
  });

  it("never caches a failed synthesis", async () => {
    const { client, files } = fixture();
    const synth = async () => { throw new Error("unavailable"); };
    await expect(sentenceAudio("కమల", sentenceStore(client, "teacher"), synth)).rejects.toThrow("unavailable");
    expect(files.size).toBe(0);
  });
});
