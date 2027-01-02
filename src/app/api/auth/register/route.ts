import { NextResponse } from "next/server";
import {
  getRoleHomePath,
  isPrivilegedRole,
  registerSchema,
} from "@/lib/validators/auth";
import { consumeEmailVerificationToken } from "@/server/auth/email-otp";
import {
  ACCESS_COOKIE_NAME,
  getAccessCookieOptions,
  getRefreshCookieOptions,
  issueJwtPair,
  REFRESH_COOKIE_NAME,
} from "@/server/auth/session";
import { registerUser } from "@/server/auth/user-store";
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
  const limit = checkRateLimit({
    key: `register:${ip}`,
    limit: 8,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    const firstFieldError = Object.values(
      parsed.error.flatten().fieldErrors
    ).flat()[0];
    return NextResponse.json(
      {
        error: firstFieldError ?? "Please fix the highlighted fields",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (isPrivilegedRole(parsed.data.role)) {
    return NextResponse.json(
      { error: "Self-registration is not allowed for this role" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const otpValid = consumeEmailVerificationToken(
    parsed.data.verificationToken,
    parsed.data.email
  );
  if (!otpValid) {
    return NextResponse.json(
      { error: "Please verify your email address with OTP first" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = registerUser(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status, headers: { "Cache-Control": "no-store" } }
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
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getRefreshCookieOptions()
  );
  return response;
}
