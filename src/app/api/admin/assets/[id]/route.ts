import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { updateAssetSchema, uuidParamSchema } from "@/lib/validators/admin";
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
    "assets",
    "edit",
    "admin-assets-patch",
    40
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid asset ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateAssetSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "Invalid asset update payload" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [updated] = await db
      .update(schema.companyAssets)
      .set({
        ...parsed.data,
        purchaseDate: parsed.data.purchaseDate
          ? new Date(parsed.data.purchaseDate)
          : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.companyAssets.id, id),
          eq(schema.companyAssets.organizationId, orgId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "update_asset",
      resource: `asset:${updated.id}`,
      outcome: "success",
      metadata: { fields: Object.keys(parsed.data) },
    });

    return NextResponse.json({
      asset: {
        id: updated.id,
        name: updated.name,
        assetClass: updated.assetClass,
        category: updated.category,
        serialOrTag: updated.serialOrTag ?? null,
        location: updated.location ?? null,
        assignedTo: updated.assignedTo ?? null,
        purchaseDate: updated.purchaseDate.toISOString(),
        purchaseValueCents: updated.purchaseValueCents,
        currentValueCents: updated.currentValueCents,
        status: updated.status,
        notes: updated.notes ?? null,
      },
    });
  } catch (error) {
    return handleDbError(error, "Unable to update asset.");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireHrPermissionMutation(
    request,
    "assets",
    "delete",
    "admin-assets-delete",
    20
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid asset ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [deleted] = await db
      .delete(schema.companyAssets)
      .where(
        and(
          eq(schema.companyAssets.id, id),
          eq(schema.companyAssets.organizationId, orgId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "delete_asset",
      resource: `asset:${deleted.id}`,
      outcome: "flagged",
      metadata: { name: deleted.name },
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    return handleDbError(error, "Unable to delete asset.");
  }
}
