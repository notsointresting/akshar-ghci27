import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";

/** Paths a signed-out visitor may open. Everything else redirects to /login. */
const PUBLIC = ["/login", "/auth", "/compare", "/lesson", "/board"];

/** Refreshes the Supabase session cookie on each request and gates pages behind sign-in. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!data.user && path !== "/offline" && !PUBLIC.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    response = NextResponse.redirect(url);
  }
  // A local storage namespace only. The database still verifies the signed-in user and applies RLS.
  if (data.user) {
    if (request.cookies.get("akshar-owner")?.value !== data.user.id)
      response.cookies.set("akshar-owner", data.user.id, { path: "/", sameSite: "lax", maxAge: 31_536_000 });
  } else if (request.cookies.has("akshar-owner")) {
    response.cookies.delete("akshar-owner");
  }
  return response;
}
