import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateEmployeeSchema, uuidParamSchema } from "@/lib/validators/admin";
import {
  handleDbError,
  requireHrOrAdminRead,
  requireHrPermissionMutation,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireHrOrAdminRead(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid employee ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [row] = await db
      .select()
      .from(schema.workers)
      .where(
        and(
          eq(schema.workers.id, id),
          eq(schema.workers.organizationId, orgId),
          eq(schema.workers.type, "human")
        )
      )
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({
      employee: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone ?? null,
        role: row.role,
        department: row.department,
        clientId: row.clientId ?? null,
        type: "human" as const,
        status: row.status,
        compensationCents: row.compensationCents,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: row.autonomyLevel,
        lastRunAt: row.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to fetch employee.");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireHrPermissionMutation(
    request,
    "employees",
    "edit",
    "admin-employees-patch",
    40
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid employee ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateEmployeeSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid employee update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();

    if (parsed.data.clientId) {
      const [client] = await db
        .select({ id: schema.clients.id })
        .from(schema.clients)
        .where(
          and(
            eq(schema.clients.id, parsed.data.clientId),
            eq(schema.clients.organizationId, orgId)
          )
        )
        .limit(1);
      if (!client) {
        return NextResponse.json(
          { error: "Selected client account not found" },
          { status: 400 }
        );
      }
    }

    const [updated] = await db
      .update(schema.workers)
      .set(parsed.data)
      .where(
        and(
          eq(schema.workers.id, id),
          eq(schema.workers.organizationId, orgId),
          eq(schema.workers.type, "human")
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_employee",
      resource: `employee:${updated.id}`,
      outcome: "success",
      metadata: { fields: Object.keys(parsed.data) },
    });

    return NextResponse.json({
      employee: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone ?? null,
        role: updated.role,
        department: updated.department,
        clientId: updated.clientId ?? null,
        type: "human" as const,
        status: updated.status,
        compensationCents: updated.compensationCents,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: updated.autonomyLevel,
        lastRunAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update employee.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireHrPermissionMutation(
    request,
    "employees",
    "delete",
    "admin-employees-delete",
    20
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid employee ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.workers)
      .where(
        and(
          eq(schema.workers.id, id),
          eq(schema.workers.organizationId, orgId),
          eq(schema.workers.type, "human")
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_employee",
      resource: `employee:${deleted.id}`,
      outcome: "flagged",
      metadata: { name: deleted.name },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete employee.");
  }
}
