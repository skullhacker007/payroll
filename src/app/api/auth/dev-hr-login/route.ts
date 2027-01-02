import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  getAccessCookieOptions,
  getRefreshCookieOptions,
  issueJwtPair,
  REFRESH_COOKIE_NAME,
} from "@/server/auth/session";
import { findUserByEmail } from "@/server/auth/user-store";
import { isSameOriginRequest } from "@/server/security/csrf";

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const hrUser = findUserByEmail("hr@agentpayroll.com");
  if (!hrUser || hrUser.role !== "hr") {
    return NextResponse.json(
      { error: "HR demo account unavailable" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { accessToken, refreshToken } = issueJwtPair({
    userId: hrUser.id,
    email: hrUser.email,
    name: hrUser.name,
    role: hrUser.role,
    department: hrUser.department,
  });

  const response = NextResponse.json(
    {
      redirectTo: "/hr",
    },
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
