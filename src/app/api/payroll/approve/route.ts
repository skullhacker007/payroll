import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { uuidParamSchema } from "@/lib/validators/admin";
import { approveActionSchema } from "@/lib/validators/payroll";
import {
  handleDbError,
  requireAdminMutation,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "payroll-approve", 30);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = approveActionSchema.safeParse(body);

  if (!parsed.success || !uuidParamSchema.safeParse(parsed.data.approvalId).success) {
    return NextResponse.json(
      {
        error: "Invalid approval decision",
        issues: parsed.success ? undefined : parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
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
        payrollRunId: schema.agentApprovals.payrollRunId,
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

    if (
      updated.payrollRunId &&
      updated.action === "finalize_payroll_run" &&
      parsed.data.decision === "approved"
    ) {
      await db
        .update(schema.payrollRuns)
        .set({ status: "approved" })
        .where(
          and(
            eq(schema.payrollRuns.id, updated.payrollRunId),
            eq(schema.payrollRuns.organizationId, organizationId)
          )
        );
    }

    await recordAdminAudit({
      organizationId,
      actorName: auth.session.name,
      action: `approval_${parsed.data.decision}`,
      resource: `approval:${updated.id}`,
      outcome: parsed.data.decision === "approved" ? "success" : "flagged",
      metadata: {
        action: updated.action,
        reviewerNote: parsed.data.reviewerNote ?? null,
      },
    });

    return NextResponse.json({
      approvalId: updated.id,
      status: updated.status,
      reviewedBy: auth.session.email,
      reviewerNote: parsed.data.reviewerNote ?? null,
      reviewedAt: (updated.reviewedAt ?? reviewedAt).toISOString(),
    });
  } catch (error) {
    return handleDbError(error, "Unable to process approval decision.");
  }
}
