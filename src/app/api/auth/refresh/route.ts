import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revokeJwt, verifyJwt } from "@/server/auth/jwt";
import {
  ACCESS_COOKIE_NAME,
  getAccessCookieOptions,
  getClearCookieOptions,
  getRefreshCookieOptions,
  issueJwtPair,
  REFRESH_COOKIE_NAME,
} from "@/server/auth/session";
import { isSameOriginRequest } from "@/server/security/csrf";

/**
 * Rotate Refresh JWT and issue a fresh Access + Refresh JWT pair.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const store = await cookies();
  const oldRefresh = store.get(REFRESH_COOKIE_NAME)?.value;
  const claims = verifyJwt(oldRefresh, "refresh");

  if (!claims) {
    const res = NextResponse.json(
      { error: "Invalid or expired refresh token" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
    res.cookies.set(ACCESS_COOKIE_NAME, "", getClearCookieOptions("/"));
    res.cookies.set(REFRESH_COOKIE_NAME, "", getClearCookieOptions("/api/auth"));
    return res;
  }

  // Revoke old refresh token to enforce single-use rotation
  revokeJwt(claims.jti, claims.exp);

  const { accessToken, refreshToken } = issueJwtPair({
    userId: claims.sub,
    email: claims.email,
    name: claims.name,
    role: claims.role,
    department: claims.department,
  });

  const response = NextResponse.json(
    { ok: true, tokenType: "Bearer" },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getRefreshCookieOptions()
  );
  return response;
}
