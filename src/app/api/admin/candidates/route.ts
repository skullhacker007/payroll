import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createCandidateSchema } from "@/lib/validators/admin";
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
      .from(schema.candidates)
      .where(eq(schema.candidates.organizationId, orgId))
      .orderBy(desc(schema.candidates.appliedAt));

    return NextResponse.json({
      candidates: rows.map((c) => ({
        id: c.id,
        requisitionId: c.requisitionId ?? null,
        name: c.name,
        roleTitle: c.roleTitle,
        department: c.department,
        experienceYears: c.experienceYears,
        expectedCtcAnnualCents: c.expectedCtcAnnualCents,
        stage: c.stage,
        source: c.source,
        appliedAt: c.appliedAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load candidates.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "admin-candidates-post", 30);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createCandidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid candidate payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();

    if (parsed.data.requisitionId) {
      const [req] = await db
        .select({ id: schema.jobRequisitions.id })
        .from(schema.jobRequisitions)
        .where(
          and(
            eq(schema.jobRequisitions.id, parsed.data.requisitionId),
            eq(schema.jobRequisitions.organizationId, orgId)
          )
        )
        .limit(1);
      if (!req) {
        return NextResponse.json(
          { error: "Selected job requisition not found" },
          { status: 400 }
        );
      }
    }

    const [created] = await db
      .insert(schema.candidates)
      .values({
        organizationId: orgId,
        requisitionId: parsed.data.requisitionId ?? null,
        name: parsed.data.name,
        roleTitle: parsed.data.roleTitle,
        department: parsed.data.department,
        experienceYears: parsed.data.experienceYears,
        expectedCtcAnnualCents: parsed.data.expectedCtcAnnualCents,
        stage: parsed.data.stage,
        source: parsed.data.source,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_candidate",
      resource: `candidate:${created.id}`,
      outcome: "success",
      metadata: { name: created.name, stage: created.stage },
    });

    return NextResponse.json(
      {
        candidate: {
          id: created.id,
          requisitionId: created.requisitionId ?? null,
          name: created.name,
          roleTitle: created.roleTitle,
          department: created.department,
          experienceYears: created.experienceYears,
          expectedCtcAnnualCents: created.expectedCtcAnnualCents,
          stage: created.stage,
          source: created.source,
          appliedAt: created.appliedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create candidate.");
  }
}
