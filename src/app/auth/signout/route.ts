import { NextResponse, type NextRequest } from "next/server";
import { AI_TEST_COOKIE } from "@/lib/story/session-settings";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  const response = NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  response.cookies.delete("akshar-owner");
  response.cookies.set(AI_TEST_COOKIE, "", { path: "/api", httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 0 });
  return response;
}
