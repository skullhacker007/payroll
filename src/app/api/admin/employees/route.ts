import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createEmployeeSchema } from "@/lib/validators/admin";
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
      .from(schema.workers)
      .where(
        and(
          eq(schema.workers.organizationId, orgId),
          eq(schema.workers.type, "human")
        )
      )
      .orderBy(asc(schema.workers.name));

    return NextResponse.json({
      employees: rows.map((w) => ({
        id: w.id,
        name: w.name,
        email: w.email,
        phone: w.phone ?? null,
        role: w.role,
        department: w.department,
        clientId: w.clientId ?? null,
        type: "human" as const,
        status: w.status,
        compensationCents: w.compensationCents,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: w.autonomyLevel,
        lastRunAt: w.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load employees.");
  }
}

export async function POST(request: Request) {
  const auth = await requireHrPermissionMutation(
    request,
    "employees",
    "write",
    "admin-employees-post",
    30
  );
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid employee payload",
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
      .insert(schema.workers)
      .values({
        organizationId: orgId,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        role: parsed.data.role,
        department: parsed.data.department,
        clientId: parsed.data.clientId ?? null,
        compensationCents: parsed.data.compensationCents,
        status: parsed.data.status,
        type: "human",
        autonomyLevel: "autonomous",
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_employee",
      resource: `employee:${created.id}`,
      outcome: "success",
      metadata: { email: created.email, department: created.department },
    });

    return NextResponse.json(
      {
        employee: {
          id: created.id,
          name: created.name,
          email: created.email,
          phone: created.phone ?? null,
          role: created.role,
          department: created.department,
          clientId: created.clientId ?? null,
          type: "human" as const,
          status: created.status,
          compensationCents: created.compensationCents,
          usageCostCents: 0,
          currency: "INR",
          autonomyLevel: created.autonomyLevel,
          lastRunAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create employee.");
  }
}
