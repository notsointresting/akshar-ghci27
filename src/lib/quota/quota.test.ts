import { describe, expect, it, vi } from "vitest";
import { DAILY_LIMIT, takeQuota } from ".";

const client = (data: unknown, error: unknown = null) => ({ rpc: vi.fn(async () => ({ data, error })) });

describe("AI quota", () => {
  it("follows the database answer", async () => {
    expect(await takeQuota(client(true), "a", "story")).toBe(true);
    expect(await takeQuota(client(false), "a", "story")).toBe(false);
  });
  it("still caps each teacher per day when the database function is missing", async () => {
    const down = client(null, { code: "PGRST202" });
    const now = Date.parse("2026-12-22T09:00:00Z");
    for (let i = 0; i < DAILY_LIMIT.story; i++) expect(await takeQuota(down, "b", "story", now)).toBe(true);
    expect(await takeQuota(down, "b", "story", now)).toBe(false);
    expect(await takeQuota(down, "c", "story", now)).toBe(true);
    expect(await takeQuota(down, "b", "story", now + 86_400_000)).toBe(true);
  });
});
