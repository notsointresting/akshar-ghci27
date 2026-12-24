import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip API routes (they check the teacher themselves and answer 401), build output,
  // and PWA files the service worker must be able to fetch while signed out or offline.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sw.js|swe-worker.*|manifest.webmanifest|icons|fonts|.*\\.(?:svg|png|jpg|jpeg|webp|woff2?)$).*)"],
};
