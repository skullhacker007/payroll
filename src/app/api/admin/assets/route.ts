import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createAssetSchema } from "@/lib/validators/admin";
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
      .from(schema.companyAssets)
      .where(eq(schema.companyAssets.organizationId, orgId))
      .orderBy(desc(schema.companyAssets.purchaseDate));

    return NextResponse.json({
      assets: rows.map((row) => ({
        id: row.id,
        name: row.name,
        assetClass: row.assetClass,
        category: row.category,
        serialOrTag: row.serialOrTag ?? null,
        location: row.location ?? null,
        assignedTo: row.assignedTo ?? null,
        purchaseDate: row.purchaseDate.toISOString(),
        purchaseValueCents: row.purchaseValueCents,
        currentValueCents: row.currentValueCents,
        status: row.status,
        notes: row.notes ?? null,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load assets.");
  }
}

export async function POST(request: Request) {
  const auth = await requireHrPermissionMutation(
    request,
    "assets",
    "write",
    "admin-assets-post",
    30
  );
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createAssetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid asset payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [created] = await db
      .insert(schema.companyAssets)
      .values({
        organizationId: orgId,
        name: parsed.data.name,
        assetClass: parsed.data.assetClass,
        category: parsed.data.category,
        serialOrTag: parsed.data.serialOrTag ?? null,
        location: parsed.data.location ?? null,
        assignedTo: parsed.data.assignedTo ?? null,
        purchaseDate: new Date(parsed.data.purchaseDate),
        purchaseValueCents: parsed.data.purchaseValueCents,
        currentValueCents:
          parsed.data.currentValueCents > 0
            ? parsed.data.currentValueCents
            : parsed.data.purchaseValueCents,
        status: parsed.data.status,
        notes: parsed.data.notes ?? null,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_asset",
      resource: `asset:${created.id}`,
      outcome: "success",
      metadata: { name: created.name, assetClass: created.assetClass },
    });

    return NextResponse.json(
      {
        asset: {
          id: created.id,
          name: created.name,
          assetClass: created.assetClass,
          category: created.category,
          serialOrTag: created.serialOrTag ?? null,
          location: created.location ?? null,
          assignedTo: created.assignedTo ?? null,
          purchaseDate: created.purchaseDate.toISOString(),
          purchaseValueCents: created.purchaseValueCents,
          currentValueCents: created.currentValueCents,
          status: created.status,
          notes: created.notes ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create asset.");
  }
}
