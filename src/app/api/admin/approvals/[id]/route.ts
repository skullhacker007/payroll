import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateApprovalSchema, uuidParamSchema } from "@/lib/validators/admin";
import {
  handleDbError,
  requireAdminMutation,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-approvals-patch", 30);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid approval ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid approval decision" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();

    const [updated] = await db
      .update(schema.agentApprovals)
      .set({
        status: parsed.data.status,
        reviewedAt: new Date(),
      })
      .where(
        and(
          eq(schema.agentApprovals.id, id),
          eq(schema.agentApprovals.organizationId, orgId),
          eq(schema.agentApprovals.status, "pending")
        )
      )
      .returning();

    if (!updated) {
      const [existing] = await db
        .select({ id: schema.agentApprovals.id })
        .from(schema.agentApprovals)
        .where(
          and(
            eq(schema.agentApprovals.id, id),
            eq(schema.agentApprovals.organizationId, orgId)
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
      parsed.data.status === "approved"
    ) {
      await db
        .update(schema.payrollRuns)
        .set({ status: "approved" })
        .where(
          and(
            eq(schema.payrollRuns.id, updated.payrollRunId),
            eq(schema.payrollRuns.organizationId, orgId)
          )
        );
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action:
        parsed.data.status === "approved"
          ? "approve_request"
          : "reject_request",
      resource: `approval:${updated.id}`,
      outcome: parsed.data.status === "approved" ? "success" : "flagged",
    });

    return NextResponse.json({
      approval: {
        id: updated.id,
        status: updated.status,
        payrollRunId: updated.payrollRunId,
        reviewedAt: updated.reviewedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update approval decision.");
  }
}
