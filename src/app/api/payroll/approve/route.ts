import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { approveActionSchema } from "@/lib/validators/payroll";
import { getRequestSession } from "@/server/auth/session";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";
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

  const organizationId = await getPrimaryOrganizationId();
  const db = getDb();
  const reviewedAt = new Date();

  // Only a pending approval can be decided, so a decision is recorded once.
  const [updated] = await db
    .update(schema.agentApprovals)
    .set({ status: parsed.data.decision, reviewedAt })
    .where(
      and(
        eq(schema.agentApprovals.id, parsed.data.approvalId),
        eq(schema.agentApprovals.organizationId, organizationId),
        eq(schema.agentApprovals.status, "pending")
      )
    )
    .returning({
      id: schema.agentApprovals.id,
      action: schema.agentApprovals.action,
      status: schema.agentApprovals.status,
      reviewedAt: schema.agentApprovals.reviewedAt,
    });

  if (!updated) {
    const [existing] = await db
      .select({ id: schema.agentApprovals.id })
      .from(schema.agentApprovals)
      .where(
        and(
          eq(schema.agentApprovals.id, parsed.data.approvalId),
          eq(schema.agentApprovals.organizationId, organizationId)
        )
      )
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Approval not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "This approval has already been decided" },
      { status: 409 }
    );
  }

  await recordAdminAudit({
    organizationId,
    actorName: session.name,
    action: `approval_${parsed.data.decision}`,
    resource: `approval:${updated.id}`,
    outcome: "success",
    metadata: {
      action: updated.action,
      reviewerNote: parsed.data.reviewerNote ?? null,
    },
  });

  return NextResponse.json({
    approvalId: updated.id,
    status: updated.status,
    reviewedBy: session.email,
    reviewerNote: parsed.data.reviewerNote ?? null,
    reviewedAt: (updated.reviewedAt ?? reviewedAt).toISOString(),
  });
}
