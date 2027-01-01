import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateClientSchema, uuidParamSchema } from "@/lib/validators/admin";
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
  const auth = await requireAdminMutation(request, "admin-clients-patch", 40);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid client ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateClientSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid client update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const updateValues: Partial<typeof schema.clients.$inferInsert> = {
      ...parsed.data,
      nextCycleDate: parsed.data.nextCycleDate
        ? new Date(parsed.data.nextCycleDate)
        : undefined,
      updatedAt: new Date(),
    };

    const [updated] = await db
      .update(schema.clients)
      .set(updateValues)
      .where(
        and(
          eq(schema.clients.id, id),
          eq(schema.clients.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_client",
      resource: `client:${updated.id}`,
      outcome: "success",
      metadata: { fields: Object.keys(parsed.data) },
    });

    return NextResponse.json({
      client: {
        id: updated.id,
        name: updated.name,
        industry: updated.industry,
        contactName: updated.contactName,
        contactEmail: updated.contactEmail,
        contactPhone: updated.contactPhone ?? null,
        employeeCount: updated.employeeCount,
        monthlyRetainerCents: updated.monthlyRetainerCents,
        nextCycleDate: updated.nextCycleDate.toISOString(),
        slaHealth: updated.slaHealth,
        status: updated.status,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update client.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-clients-delete", 20);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid client ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.clients)
      .where(
        and(
          eq(schema.clients.id, id),
          eq(schema.clients.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_client",
      resource: `client:${deleted.id}`,
      outcome: "flagged",
      metadata: { name: deleted.name },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete client.");
  }
}
