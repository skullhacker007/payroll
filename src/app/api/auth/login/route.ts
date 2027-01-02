import { NextResponse } from "next/server";
import { getRoleHomePath, loginSchema } from "@/lib/validators/auth";
import {
  isAdminAuthConfigured,
  isValidAdminAccessKey,
  isValidAdminLoginSlug,
} from "@/server/auth/admin-security";
import {
  ACCESS_COOKIE_NAME,
  getAccessCookieOptions,
  getRefreshCookieOptions,
  issueJwtPair,
  REFRESH_COOKIE_NAME,
} from "@/server/auth/session";
import { authenticateUser } from "@/server/auth/user-store";
import { isSameOriginRequest } from "@/server/security/csrf";
import { checkRateLimit } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/sanitize";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid login credentials",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const isAdminAttempt = parsed.data.role === "admin";
  const isHrAttempt = parsed.data.role === "hr";
  const isPrivilegedAttempt = isAdminAttempt || isHrAttempt;

  // Stricter sliding-window rate limit for privileged authentication attempts.
  const ipLimit = checkRateLimit({
    key: isPrivilegedAttempt
      ? `${parsed.data.role}-login:ip:${ip}`
      : `login:${ip}`,
    limit: isPrivilegedAttempt ? 5 : 12,
    windowMs: isPrivilegedAttempt ? 15 * 60 * 1000 : 5 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  if (isPrivilegedAttempt) {
    const emailLimit = checkRateLimit({
      key: `${parsed.data.role}-login:email:${parsed.data.email}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait and try again." },
        {
          status: 429,
          headers: {
            "Retry-After": String(emailLimit.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        }
      );
    }
  }

  if (isAdminAttempt) {
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        { error: "Authentication service unavailable" },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const validSlug = isValidAdminLoginSlug(parsed.data.adminSlug);
    const validKey = isValidAdminAccessKey(parsed.data.adminAccessKey);
    if (!validSlug || !validKey) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const result = authenticateUser(
    parsed.data.email,
    parsed.data.password,
    parsed.data.role
  );

  if (!result.ok) {
    return NextResponse.json(
      { error: isPrivilegedAttempt ? "Invalid credentials" : result.error },
      {
        status: isPrivilegedAttempt ? 401 : result.status,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const { accessToken, refreshToken } = issueJwtPair({
    userId: result.user.id,
    email: result.user.email,
    name: result.user.name,
    role: result.user.role,
    department: result.user.department,
  });

  const redirectTo = getRoleHomePath(result.user.role);
  const response = NextResponse.json(
    {
      user: result.user,
      tokenType: "Bearer",
      redirectTo,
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
