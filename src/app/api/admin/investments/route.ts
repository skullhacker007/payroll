import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createInvestmentSchema } from "@/lib/validators/admin";
import {
  handleDbError,
  requireAdminMutation,
  requireAdminRead,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

export async function GET(request: Request) {
  const auth = await requireAdminRead(request);
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const rows = await db
      .select()
      .from(schema.companyInvestments)
      .where(eq(schema.companyInvestments.organizationId, orgId))
      .orderBy(desc(schema.companyInvestments.investedDate));

    return NextResponse.json({
      investments: rows.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        investorName: row.investorName,
        amountCents: row.amountCents,
        investedDate: row.investedDate.toISOString(),
        notes: row.notes ?? null,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load investments.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "admin-investments-post", 30);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createInvestmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid investment payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [created] = await db
      .insert(schema.companyInvestments)
      .values({
        organizationId: orgId,
        title: parsed.data.title,
        category: parsed.data.category,
        investorName: parsed.data.investorName,
        amountCents: parsed.data.amountCents,
        investedDate: new Date(parsed.data.investedDate),
        notes: parsed.data.notes ?? null,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_investment",
      resource: `investment:${created.id}`,
      outcome: "success",
      metadata: { title: created.title, amountCents: created.amountCents },
    });

    return NextResponse.json(
      {
        investment: {
          id: created.id,
          title: created.title,
          category: created.category,
          investorName: created.investorName,
          amountCents: created.amountCents,
          investedDate: created.investedDate.toISOString(),
          notes: created.notes ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create investment.");
  }
}
