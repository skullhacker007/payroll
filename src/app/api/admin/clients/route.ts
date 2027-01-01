import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createClientSchema } from "@/lib/validators/admin";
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
      .from(schema.clients)
      .where(eq(schema.clients.organizationId, orgId))
      .orderBy(desc(schema.clients.monthlyRetainerCents));

    return NextResponse.json({
      clients: rows.map((c) => ({
        id: c.id,
        name: c.name,
        industry: c.industry,
        contactName: c.contactName,
        contactEmail: c.contactEmail,
        contactPhone: c.contactPhone ?? null,
        employeeCount: c.employeeCount,
        monthlyRetainerCents: c.monthlyRetainerCents,
        nextCycleDate: c.nextCycleDate.toISOString(),
        slaHealth: c.slaHealth,
        status: c.status,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load clients.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "admin-clients-post", 30);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid client payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [created] = await db
      .insert(schema.clients)
      .values({
        organizationId: orgId,
        name: parsed.data.name,
        industry: parsed.data.industry,
        contactName: parsed.data.contactName,
        contactEmail: parsed.data.contactEmail,
        contactPhone: parsed.data.contactPhone ?? null,
        employeeCount: parsed.data.employeeCount,
        monthlyRetainerCents: parsed.data.monthlyRetainerCents,
        nextCycleDate: new Date(parsed.data.nextCycleDate),
        slaHealth: parsed.data.slaHealth,
        status: parsed.data.status,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_client",
      resource: `client:${created.id}`,
      outcome: "success",
      metadata: { name: created.name },
    });

    return NextResponse.json(
      {
        client: {
          id: created.id,
          name: created.name,
          industry: created.industry,
          contactName: created.contactName,
          contactEmail: created.contactEmail,
          contactPhone: created.contactPhone ?? null,
          employeeCount: created.employeeCount,
          monthlyRetainerCents: created.monthlyRetainerCents,
          nextCycleDate: created.nextCycleDate.toISOString(),
          slaHealth: created.slaHealth,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create client.");
  }
}
