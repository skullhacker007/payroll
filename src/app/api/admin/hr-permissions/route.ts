import { NextResponse } from "next/server";
import { z } from "zod";
import { isDbConfigured } from "@/lib/env";
import {
  ALL_HR_SIDEBAR_TABS,
  deleteHrPermissionGrant,
  getDefaultHrPermissions,
  getHrPermissionsForEmail,
  getHrSidebarTabsForEmail,
  listHrPermissionGrants,
  upsertHrPermissionGrant,
} from "@/server/auth/hr-permissions";
import { listUsersByRole } from "@/server/auth/user-store";
import {
  requireAdminMutation,
  requireAdminRead,
} from "@/server/security/admin-api";
import {
  getPrimaryOrganizationId,
  recordAdminAudit,
} from "@/server/services/admin-dashboard";

const modulePermissionSchema = z
  .object({
    read: z.boolean(),
    write: z.boolean(),
    edit: z.boolean(),
    delete: z.boolean(),
  })
  .strict();

const upsertHrPermissionSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .email("Please enter a valid HR email address"),
    permissions: z
      .object({
        employees: modulePermissionSchema,
        assets: modulePermissionSchema,
        leaves: modulePermissionSchema,
      })
      .strict(),
    sidebarTabs: z
      .array(
        z.enum(
          ALL_HR_SIDEBAR_TABS as unknown as [
            "overview",
            "assets",
            "employees",
            "payroll",
            "tax",
            "benefits",
            "leaves",
            "lifecycle",
            "profile",
          ]
        )
      )
      .min(1)
      .optional(),
  })
  .strict();

const emailQuerySchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email("Invalid email address");

async function tryRecordAudit(params: {
  actorName: string;
  action: string;
  resource: string;
  metadata: Record<string, unknown>;
}) {
  if (!isDbConfigured()) return;
  try {
    const orgId = await getPrimaryOrganizationId();
    await recordAdminAudit({
      organizationId: orgId,
      actorName: params.actorName,
      action: params.action,
      resource: params.resource,
      outcome: "success",
      metadata: params.metadata,
    });
  } catch (error) {
    console.error("[hr-permissions] audit skipped", error);
  }
}

export async function GET(request: Request) {
  const auth = await requireAdminRead(request);
  if (!auth.ok) return auth.response;

  const hrUsers = listUsersByRole("hr").map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    permissions: getHrPermissionsForEmail(u.email, "hr"),
    sidebarTabs: getHrSidebarTabsForEmail(u.email, "hr"),
  }));

  return NextResponse.json(
    {
      defaultPolicy: getDefaultHrPermissions(),
      grants: listHrPermissionGrants(),
      hrUsers,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdminMutation(request, "admin-hr-perms-put", 40);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = upsertHrPermissionSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = Object.values(
      parsed.error.flatten().fieldErrors
    ).flat()[0];
    return NextResponse.json(
      {
        error: firstIssue ?? "Invalid HR permission payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const grant = upsertHrPermissionGrant(
    parsed.data.email,
    parsed.data.permissions,
    auth.session.email,
    parsed.data.sidebarTabs
  );

  await tryRecordAudit({
    actorName: auth.session.name,
    action: "update_hr_permissions",
    resource: `hr_permissions:${grant.email}`,
    metadata: { email: grant.email, permissions: grant.permissions },
  });

  return NextResponse.json(
    { grant },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireAdminMutation(request, "admin-hr-perms-delete", 30);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const rawEmail = url.searchParams.get("email") ?? "";
  const parsed = emailQuerySchema.safeParse(rawEmail);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid HR email" }, { status: 400 });
  }

  const removed = deleteHrPermissionGrant(parsed.data);
  if (!removed) {
    return NextResponse.json(
      { error: "No custom permissions found for this email" },
      { status: 404 }
    );
  }

  await tryRecordAudit({
    actorName: auth.session.name,
    action: "revoke_hr_permissions",
    resource: `hr_permissions:${parsed.data}`,
    metadata: { email: parsed.data },
  });

  return NextResponse.json(
    { deletedEmail: parsed.data },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
