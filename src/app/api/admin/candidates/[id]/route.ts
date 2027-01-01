import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateCandidateSchema, uuidParamSchema } from "@/lib/validators/admin";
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
  const auth = await requireAdminMutation(request, "admin-candidates-patch", 40);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid candidate ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateCandidateSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid candidate update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();

    if (parsed.data.requisitionId) {
      const [req] = await db
        .select({ id: schema.jobRequisitions.id })
        .from(schema.jobRequisitions)
        .where(
          and(
            eq(schema.jobRequisitions.id, parsed.data.requisitionId),
            eq(schema.jobRequisitions.organizationId, orgId)
          )
        )
        .limit(1);
      if (!req) {
        return NextResponse.json(
          { error: "Selected job requisition not found" },
          { status: 400 }
        );
      }
    }

    const [updated] = await db
      .update(schema.candidates)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(
        and(
          eq(schema.candidates.id, id),
          eq(schema.candidates.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_candidate",
      resource: `candidate:${updated.id}:${updated.stage}`,
      outcome: "success",
    });

    return NextResponse.json({
      candidate: {
        id: updated.id,
        requisitionId: updated.requisitionId ?? null,
        name: updated.name,
        roleTitle: updated.roleTitle,
        department: updated.department,
        experienceYears: updated.experienceYears,
        expectedCtcAnnualCents: updated.expectedCtcAnnualCents,
        stage: updated.stage,
        source: updated.source,
        appliedAt: updated.appliedAt.toISOString(),
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update candidate.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-candidates-delete", 20);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid candidate ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.candidates)
      .where(
        and(
          eq(schema.candidates.id, id),
          eq(schema.candidates.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_candidate",
      resource: `candidate:${deleted.id}`,
      outcome: "flagged",
      metadata: { name: deleted.name },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete candidate.");
  }
}
