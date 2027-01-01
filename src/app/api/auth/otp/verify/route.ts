import { NextResponse } from "next/server";
import { verifyOtpSchema } from "@/lib/validators/auth";
import { verifyEmailOtp } from "@/server/auth/email-otp";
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
    key: `otp-verify:ip:${ip}`,
    limit: 12,
    windowMs: 10 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please try again later." },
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
  const parsed = verifyOtpSchema.safeParse(body);

  if (!parsed.success) {
    const firstIssue = Object.values(
      parsed.error.flatten().fieldErrors
    ).flat()[0];
    return NextResponse.json(
      {
        error: firstIssue ?? "Invalid verification code",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verified = verifyEmailOtp(parsed.data.email, parsed.data.otp);
  if (!verified.ok) {
    return NextResponse.json(
      { error: verified.error },
      { status: verified.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      verificationToken: verified.verificationToken,
      expiresInSeconds: verified.expiresInSeconds,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
