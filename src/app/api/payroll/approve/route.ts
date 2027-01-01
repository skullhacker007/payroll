import { NextResponse } from "next/server";
import { approveActionSchema } from "@/lib/validators/payroll";
import { getRequestSession } from "@/server/auth/session";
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

  const session = await getRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const limit = checkRateLimit({
    key: `payroll-approve:${getClientIp(request)}`,
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = approveActionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid approval decision",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    approvalId: parsed.data.approvalId,
    status: parsed.data.decision,
    reviewedBy: session.email,
    reviewerNote: parsed.data.reviewerNote ?? null,
    reviewedAt: new Date().toISOString(),
    message:
      "Decision recorded in memory (connect DATABASE_URL to persist audit log).",
  });
}
