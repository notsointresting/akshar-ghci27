import { afterEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_STORIES } from "../sample/data";
import { keepStories, offlineReady, offlineRoutes, staticAssets, warmCache } from "./warm";

afterEach(() => vi.unstubAllGlobals());

describe("offline preparation", () => {
  it("includes Progress, both groups, the fallback and all six story screens", () => {
    const paths = offlineRoutes(["kamala-aavu", "saved-1", "../auth/callback"]);
    expect(paths).toEqual(expect.arrayContaining(["/", "/make", "/progress", "/group/A", "/group/B", "/offline", "/privacy"]));
    for (const id of [...SAMPLE_STORIES.map((s) => s.id), "saved-1"])
      for (const screen of ["warmup", "check", "review", "read", "questions", "print"])
        expect(paths).toContain(`/${screen}/${id}`);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.some((p) => p.includes("..") || p.startsWith("/api/"))).toBe(false);
  });

  it("collects each script, stylesheet and font once and excludes unrelated URLs", () => {
    const js = "/_next/static/chunks/example-1.js";
    const css = "/_next/static/chunks/example.css";
    expect(staticAssets(`"${js}" "${js}" "${css}" url(../media/te.woff2) /api/tts /_next/static/../private.js`))
      .toEqual([js, css, "/_next/static/media/te.woff2"]);
  });

  it("does not claim a successful preparation when the worker is absent", async () => {
    vi.stubGlobal("navigator", {});
    expect(await offlineReady([])).toBe(false);
    await expect(warmCache()).rejects.toThrow("offline_unsupported");
  });

  it("rejects failed page requests instead of counting them as saved", async () => {
    const put = vi.fn();
    const caches = { open: async () => ({ put }) };
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({}) } });
    vi.stubGlobal("window", { caches });
    vi.stubGlobal("caches", caches);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    await expect(warmCache()).rejects.toThrow("page_unavailable");
    expect(put).not.toHaveBeenCalled();
  });

  it("saves only the missing screens of approved stories", async () => {
    const put = vi.fn();
    const match = vi.fn(async (path: string) => path === "/read/saved-1" ? new Response() : undefined);
    const caches = { open: async () => ({ put, match }) };
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({}) } });
    vi.stubGlobal("window", { caches });
    vi.stubGlobal("caches", caches);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<p></p>", { headers: { "content-type": "text/html" } })));
    await keepStories(["saved-1"]);
    expect(put.mock.calls.map((c) => c[0]).sort())
      .toEqual(["/check/saved-1", "/print/saved-1", "/questions/saved-1", "/review/saved-1", "/warmup/saved-1"]);
  });
});
