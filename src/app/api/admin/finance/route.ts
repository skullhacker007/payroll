import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createFinanceEntrySchema } from "@/lib/validators/admin";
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
      .from(schema.financeEntries)
      .where(eq(schema.financeEntries.organizationId, orgId))
      .orderBy(desc(schema.financeEntries.entryDate));

    return NextResponse.json({
      entries: rows.map((row) => ({
        id: row.id,
        scope: row.scope,
        entryType: row.entryType,
        partyName: row.partyName,
        clientId: row.clientId ?? null,
        amountCents: row.amountCents,
        entryDate: row.entryDate.toISOString(),
        description: row.description ?? null,
        status: row.status,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load finance entries.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "admin-finance-post", 40);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createFinanceEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid finance entry payload",
        issues: parsed.error.flatten().fieldErrors,
      },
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

    const [created] = await db
      .insert(schema.financeEntries)
      .values({
        organizationId: orgId,
        scope: parsed.data.scope,
        entryType: parsed.data.entryType,
        partyName: parsed.data.partyName,
        clientId: parsed.data.clientId ?? null,
        amountCents: parsed.data.amountCents,
        entryDate: new Date(parsed.data.entryDate),
        description: parsed.data.description ?? null,
        status: parsed.data.status,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_finance_entry",
      resource: `finance:${created.id}`,
      outcome: "success",
      metadata: {
        scope: created.scope,
        entryType: created.entryType,
        amountCents: created.amountCents,
      },
    });

    return NextResponse.json(
      {
        entry: {
          id: created.id,
          scope: created.scope,
          entryType: created.entryType,
          partyName: created.partyName,
          clientId: created.clientId ?? null,
          amountCents: created.amountCents,
          entryDate: created.entryDate.toISOString(),
          description: created.description ?? null,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create finance entry.");
  }
}
