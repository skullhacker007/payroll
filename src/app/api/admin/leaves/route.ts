import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createLeaveRequestSchema } from "@/lib/validators/admin";
import {
  handleDbError,
  requireHrOrAdminRead,
  requireHrPermissionMutation,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

export async function GET(request: Request) {
  const auth = await requireHrOrAdminRead(request);
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const rows = await db
      .select()
      .from(schema.leaveRequests)
      .where(eq(schema.leaveRequests.organizationId, orgId))
      .orderBy(desc(schema.leaveRequests.createdAt));

    return NextResponse.json({
      leaveRequests: rows.map((l) => ({
        id: l.id,
        workerName: l.workerName,
        department: l.department,
        leaveType: l.leaveType,
        dateRange: l.dateRange,
        days: l.days,
        reason: l.reason,
        status: l.status,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load leave requests.");
  }
}

export async function POST(request: Request) {
  const auth = await requireHrPermissionMutation(
    request,
    "leaves",
    "write",
    "admin-leaves-post",
    30
  );
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createLeaveRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid leave request payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [created] = await db
      .insert(schema.leaveRequests)
      .values({
        organizationId: orgId,
        workerName: parsed.data.workerName,
        department: parsed.data.department,
        leaveType: parsed.data.leaveType,
        dateRange: parsed.data.dateRange,
        days: parsed.data.days,
        reason: parsed.data.reason,
        status: "pending",
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_leave_request",
      resource: `leave:${created.id}`,
      outcome: "success",
    });

    return NextResponse.json(
      {
        leaveRequest: {
          id: created.id,
          workerName: created.workerName,
          department: created.department,
          leaveType: created.leaveType,
          dateRange: created.dateRange,
          days: created.days,
          reason: created.reason,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create leave request.");
  }
}
