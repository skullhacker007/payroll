import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  updateLeaveRequestSchema,
  uuidParamSchema,
} from "@/lib/validators/admin";
import {
  handleDbError,
  requireHrPermissionMutation,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireHrPermissionMutation(
    request,
    "leaves",
    "edit",
    "admin-leaves-patch",
    40
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid leave request ID" },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateLeaveRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid leave status update" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [updated] = await db
      .update(schema.leaveRequests)
      .set({
        status: parsed.data.status,
        reviewedByEmail: auth.session.email,
        reviewedAt: new Date(),
      })
      .where(
        and(
          eq(schema.leaveRequests.id, id),
          eq(schema.leaveRequests.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 }
      );
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action:
        parsed.data.status === "approved"
          ? "approve_leave"
          : parsed.data.status === "declined"
            ? "decline_leave"
            : "reopen_leave",
      resource: `leave:${updated.id}`,
      outcome: "success",
    });

    return NextResponse.json({
      leaveRequest: {
        id: updated.id,
        workerName: updated.workerName,
        department: updated.department,
        leaveType: updated.leaveType,
        dateRange: updated.dateRange,
        days: updated.days,
        reason: updated.reason,
        status: updated.status,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update leave request.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireHrPermissionMutation(
    request,
    "leaves",
    "delete",
    "admin-leaves-delete",
    20
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid leave request ID" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.leaveRequests)
      .where(
        and(
          eq(schema.leaveRequests.id, id),
          eq(schema.leaveRequests.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 }
      );
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_leave_request",
      resource: `leave:${deleted.id}`,
      outcome: "flagged",
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete leave request.");
  }
}
