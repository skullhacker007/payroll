import { NextResponse } from "next/server";
import { sendOtpSchema } from "@/lib/validators/auth";
import { issueEmailOtp } from "@/server/auth/email-otp";
import { findUserByEmail } from "@/server/auth/user-store";
import { isSameOriginRequest } from "@/server/security/csrf";
import { checkRateLimit } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/sanitize";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit({
    key: `otp-send:ip:${ip}`,
    limit: 6,
    windowMs: 10 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = sendOtpSchema.safeParse(body);

  if (!parsed.success) {
    const firstIssue = Object.values(
      parsed.error.flatten().fieldErrors
    ).flat()[0];
    return NextResponse.json(
      {
        error: firstIssue ?? "Please enter a valid work email address",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const email = parsed.data.email;

  if (findUserByEmail(email)) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409, headers: { "Cache-Control": "no-store" } }
    );
  }

  const emailLimit = checkRateLimit({
    key: `otp-send:email:${email}`,
    limit: 4,
    windowMs: 10 * 60 * 1000,
  });

  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: "Too many codes requested for this email. Please wait." },
      {
        status: 429,
        headers: {
          "Retry-After": String(emailLimit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const issued = issueEmailOtp(email);
  if (!issued.ok) {
    return NextResponse.json(
      { error: issued.error },
      {
        status: issued.status,
        headers: {
          "Cache-Control": "no-store",
          ...(issued.retryAfterSeconds
            ? { "Retry-After": String(issued.retryAfterSeconds) }
            : {}),
        },
      }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      expiresInSeconds: issued.expiresInSeconds,
      cooldownSeconds: issued.cooldownSeconds,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
