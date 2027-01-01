import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateInvestmentSchema, uuidParamSchema } from "@/lib/validators/admin";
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
  const auth = await requireAdminMutation(request, "admin-investments-patch", 40);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateInvestmentSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid investment update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [updated] = await db
      .update(schema.companyInvestments)
      .set({
        ...parsed.data,
        investedDate: parsed.data.investedDate
          ? new Date(parsed.data.investedDate)
          : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.companyInvestments.id, id),
          eq(schema.companyInvestments.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_investment",
      resource: `investment:${updated.id}`,
      outcome: "success",
      metadata: { fields: Object.keys(parsed.data) },
    });

    return NextResponse.json({
      investment: {
        id: updated.id,
        title: updated.title,
        category: updated.category,
        investorName: updated.investorName,
        amountCents: updated.amountCents,
        investedDate: updated.investedDate.toISOString(),
        notes: updated.notes ?? null,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update investment.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminMutation(request, "admin-investments-delete", 20);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.companyInvestments)
      .where(
        and(
          eq(schema.companyInvestments.id, id),
          eq(schema.companyInvestments.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_investment",
      resource: `investment:${deleted.id}`,
      outcome: "flagged",
      metadata: { title: deleted.title },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete investment.");
  }
}
