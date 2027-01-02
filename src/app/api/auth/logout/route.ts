import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  getClearCookieOptions,
  REFRESH_COOKIE_NAME,
  revokeSessionToken,
} from "@/server/auth/session";
import { isSameOriginRequest } from "@/server/security/csrf";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const store = await cookies();
  revokeSessionToken(store.get(ACCESS_COOKIE_NAME)?.value, "access");
  revokeSessionToken(store.get(REFRESH_COOKIE_NAME)?.value, "refresh");

  const response = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Clear-Site-Data": '"cache", "storage"',
      },
    }
  );
  response.cookies.set(ACCESS_COOKIE_NAME, "", getClearCookieOptions("/"));
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    "",
    getClearCookieOptions("/api/auth")
  );
  return response;
}
