import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "dn_session";

/**
 * Fast first check: no session cookie means no entry. Pages and API routes
 * still verify the cookie against the database before doing anything.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "You're signed out. Reload and enter your passcode." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/welcome", request.url));
}

export const config = {
  matcher: ["/((?!welcome|api/health|_next/|icon|apple-icon|manifest|favicon|robots).*)"],
};
