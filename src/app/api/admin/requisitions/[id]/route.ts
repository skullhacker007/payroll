import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  updateRequisitionSchema,
  uuidParamSchema,
} from "@/lib/validators/admin";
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
  const auth = await requireAdminMutation(request, "admin-reqs-patch", 40);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid requisition ID" },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateRequisitionSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid requisition update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [updated] = await db
      .update(schema.jobRequisitions)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(
        and(
          eq(schema.jobRequisitions.id, id),
          eq(schema.jobRequisitions.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Requisition not found" },
        { status: 404 }
      );
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_requisition",
      resource: `requisition:${updated.id}`,
      outcome: "success",
    });

    return NextResponse.json({
      requisition: {
        id: updated.id,
        title: updated.title,
        department: updated.department,
        location: updated.location,
        type: updated.employmentType === "Contract" ? "Contract" : "Full-Time",
        priority: updated.priority,
        openings: updated.openings,
        applicants: updated.applicants,
        hiringManager: updated.hiringManager,
        status: updated.status,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update requisition.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-reqs-delete", 20);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid requisition ID" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.jobRequisitions)
      .where(
        and(
          eq(schema.jobRequisitions.id, id),
          eq(schema.jobRequisitions.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Requisition not found" },
        { status: 404 }
      );
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_requisition",
      resource: `requisition:${deleted.id}`,
      outcome: "flagged",
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete requisition.");
  }
}
