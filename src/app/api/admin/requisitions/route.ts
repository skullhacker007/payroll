import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createRequisitionSchema } from "@/lib/validators/admin";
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
      .from(schema.jobRequisitions)
      .where(eq(schema.jobRequisitions.organizationId, orgId))
      .orderBy(desc(schema.jobRequisitions.createdAt));

    return NextResponse.json({
      requisitions: rows.map((r) => ({
        id: r.id,
        title: r.title,
        department: r.department,
        location: r.location,
        type: r.employmentType === "Contract" ? "Contract" : "Full-Time",
        priority: r.priority,
        openings: r.openings,
        applicants: r.applicants,
        hiringManager: r.hiringManager,
        status: r.status,
      })),
    });
  } catch (error) {
    return handleDbError(error, "Unable to load requisitions.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminMutation(request, "admin-reqs-post", 30);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createRequisitionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid requisition payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const orgId = await getPrimaryOrganizationId();
    const [created] = await db
      .insert(schema.jobRequisitions)
      .values({
        organizationId: orgId,
        title: parsed.data.title,
        department: parsed.data.department,
        location: parsed.data.location,
        employmentType: parsed.data.employmentType,
        priority: parsed.data.priority,
        openings: parsed.data.openings,
        applicants: parsed.data.applicants,
        hiringManager: parsed.data.hiringManager,
        status: parsed.data.status,
      })
      .returning();

    await recordAdminAudit({
      organizationId: orgId,
      actorName: auth.session.name,
      action: "create_requisition",
      resource: `requisition:${created.id}`,
      outcome: "success",
      metadata: { title: created.title },
    });

    return NextResponse.json(
      {
        requisition: {
          id: created.id,
          title: created.title,
          department: created.department,
          location: created.location,
          type: created.employmentType === "Contract" ? "Contract" : "Full-Time",
          priority: created.priority,
          openings: created.openings,
          applicants: created.applicants,
          hiringManager: created.hiringManager,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error, "Unable to create requisition.");
  }
}
