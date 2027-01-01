import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateFinanceEntrySchema, uuidParamSchema } from "@/lib/validators/admin";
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
  const auth = await requireAdminMutation(request, "admin-finance-patch", 40);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid entry ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateFinanceEntrySchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid finance entry update payload" },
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
      .update(schema.financeEntries)
      .set({
        ...parsed.data,
        entryDate: parsed.data.entryDate
          ? new Date(parsed.data.entryDate)
          : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.financeEntries.id, id),
          eq(schema.financeEntries.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Finance entry not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_finance_entry",
      resource: `finance:${updated.id}`,
      outcome: "success",
      metadata: { fields: Object.keys(parsed.data) },
    });

    return NextResponse.json({
      entry: {
        id: updated.id,
        scope: updated.scope,
        entryType: updated.entryType,
        partyName: updated.partyName,
        clientId: updated.clientId ?? null,
        amountCents: updated.amountCents,
        entryDate: updated.entryDate.toISOString(),
        description: updated.description ?? null,
        status: updated.status,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update finance entry.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-finance-delete", 20);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid entry ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.financeEntries)
      .where(
        and(
          eq(schema.financeEntries.id, id),
          eq(schema.financeEntries.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Finance entry not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_finance_entry",
      resource: `finance:${deleted.id}`,
      outcome: "flagged",
      metadata: { partyName: deleted.partyName },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete finance entry.");
  }
}
