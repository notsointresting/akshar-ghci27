import { LESSONS } from "../screens/lesson";
import { CHILDREN, SAMPLE_STORIES } from "../sample/data";

/** Cache only the app shells. Stories and marks are read from the teacher's own Dexie store. */
export const WARM_ROUTES = ["/", "/make", "/privacy", "/offline", "/login", "/progress", "/group/A", "/group/B", "/compare",
  ...CHILDREN.map((c) => "/practice/" + c.code),
  "/lesson", "/lesson/new", ...LESSONS.flatMap((l) => ["/lesson/" + l.id, "/board/" + l.id])];
const storyScreens = ["review", "warmup", "read", "print", "questions", "check"];

export function storyRoutes(ids: string[]) {
  return Array.from(new Set(ids))
    .filter((id) => /^[a-zA-Z0-9-]{1,80}$/.test(id))
    .flatMap((id) => storyScreens.map((screen) => "/" + screen + "/" + id));
}

export function offlineRoutes(approved: string[] = []) {
  return [...WARM_ROUTES, ...storyRoutes([...SAMPLE_STORIES.map((s) => s.id), ...approved])];
}

/** Next puts scripts/styles in the page and relative font URLs in its stylesheets. */
export function staticAssets(text: string) {
  const files = text.match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)\b/g) ?? [];
  const fonts = Array.from(text.matchAll(/\.\.\/media\/([\w.~-]+\.woff2)\b/g), (m) => "/_next/static/media/" + m[1]);
  return [...new Set([...files, ...fonts])].filter((path) => !path.includes("/../"));
}

export async function offlineReady(approved: string[]) {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) return false;
  const pages = await caches.open("pages");
  const assets = await caches.open("static");
  const saved = new Set((await assets.keys()).map((req) => new URL(req.url).pathname));
  const checked = new Set<string>();
  async function complete(response?: Response): Promise<boolean> {
    if (!response?.ok || response.redirected) return false;
    for (const path of staticAssets(await response.text())) {
      if (!saved.has(path)) return false;
      if (checked.has(path) || !path.endsWith(".css")) continue;
      checked.add(path);
      if (!await complete(await assets.match(path))) return false;
    }
    return true;
  }
  for (const path of offlineRoutes(approved))
    if (!await complete(await pages.match(path, { ignoreVary: true }))) return false;
  return true;
}

export const warmCache = (approved: string[] = []) => cacheRoutes(offlineRoutes(approved));

/** Saves a newly approved story's screens, so it opens without internet even if the
 *  teacher never taps "Get ready for offline" again. Pages already saved are left alone. */
export async function keepStories(ids: string[]): Promise<void> {
  if (!("caches" in window) || !ids.length) return;
  const pages = await caches.open("pages");
  const missing: string[] = [];
  for (const path of storyRoutes(ids))
    if (!await pages.match(path, { ignoreVary: true })) missing.push(path);
  if (missing.length) await cacheRoutes(missing);
}

/** Saves the two screens of a lesson the teacher made. */
export const keepLesson = (id: string) => cacheRoutes([`/lesson/${id}`, `/board/${id}`]);

async function cacheRoutes(routes: string[]): Promise<void> {
  if (!("serviceWorker" in navigator) || !("caches" in window)) throw new Error("offline_unsupported");
  const timeout = AbortSignal.timeout(15_000);
  await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, reject) => {
    timeout.addEventListener("abort", () => reject(new Error("offline_unavailable")), { once: true });
  })]);
  const pages = await caches.open("pages");
  const assets = await caches.open("static");
  const seen = new Set<string>();

  async function asset(path: string): Promise<void> {
    if (seen.has(path)) return;
    seen.add(path);
    let res = await assets.match(path);
    if (!res) {
      res = await fetch(path, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok || res.redirected) throw new Error("asset_unavailable");
      await assets.put(path, res.clone());
    }
    if (path.endsWith(".css")) await Promise.all(staticAssets(await res.text()).map(asset));
  }

  for (const path of routes) {
    const res = await fetch(path, { headers: { Accept: "text/html" }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok || res.redirected || !res.headers.get("content-type")?.includes("text/html"))
      throw new Error("page_unavailable");
    await Promise.all(staticAssets(await res.clone().text()).map(asset));
    // Explicit writes also cover the first visit, before the worker controls this tab.
    await pages.put(path, res);
  }
}
