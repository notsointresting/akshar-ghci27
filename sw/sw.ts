import { CacheFirst, ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist, StaleWhileRevalidate } from "serwist";

declare const __REV__: string;

const serwist = new Serwist({
  precacheEntries: [
    "/offline", "/favicon.ico", "/manifest.webmanifest", "/icons/apple-touch-icon.png",
    "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png",
    "/illustrations/calf-and-sparrow.webp", "/illustrations/open-book.webp",
    "/illustrations/reading-sparrow.webp", "/illustrations/theme-home.webp", "/illustrations/theme-village.webp",
  ].map((url) => ({ url, revision: __REV__ })),
  // Next appends the build hash as a query on its favicon link.
  precacheOptions: { ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^favicon\./] },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Never cache API calls, sign-in callbacks or redirects containing auth parameters.
    { matcher: ({ url }) => /^\/(api|auth)\//.test(url.pathname), handler: new NetworkOnly() },
    // Hashed build output never changes under the same URL.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
      handler: new CacheFirst({ cacheName: "static", plugins: [new ExpirationPlugin({ maxEntries: 200 })] }),
    },
    // Page data used by in-app navigation.
    {
      matcher: ({ request, url, sameOrigin }) => sameOrigin && (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")),
      // Never keep a signed-out redirect to /login, or a later visit could replay it after sign-in.
      handler: new NetworkFirst({
        cacheName: "rsc", networkTimeoutSeconds: 3, matchOptions: { ignoreVary: true },
        plugins: [{ cacheWillUpdate: async ({ response }) =>
          response.status === 200 && !response.redirected ? response : null }],
      }),
    },
    // Full page loads.
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && (request.mode === "navigate" ||
        (request.headers.get("Accept") ?? "").includes("text/html")),
      handler: new NetworkFirst({
        cacheName: "pages", networkTimeoutSeconds: 3, matchOptions: { ignoreVary: true },
        plugins: [{ cacheWillUpdate: async ({ response }) =>
          response.status === 200 && !response.redirected ? response : null }],
      }),
    },
    // Icons, images, anything else from this site.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && /\.(png|svg|ico|woff2|webmanifest)$/.test(url.pathname),
      handler: new StaleWhileRevalidate({ cacheName: "assets" }),
    },
  ],
});

serwist.setCatchHandler(async ({ request }) => {
  // A missing RSC payload can fall back to the full HTML already saved for this route.
  const url = new URL(request.url);
  if (url.origin === self.location.origin && (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc"))) {
    const html = await caches.match(url.pathname, { cacheName: "pages", ignoreVary: true });
    if (html) return html;
  }
  if (request.destination === "document") {
    const page = await serwist.matchPrecache("/offline");
    if (page) return page;
  }
  return Response.error();
});

serwist.addEventListeners();
