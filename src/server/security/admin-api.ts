import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/validators/auth";
import {
  hasHrPermission,
  type HrPermissionAction,
  type HrPermissionModule,
} from "@/server/auth/hr-permissions";
import type { SessionPayload } from "@/server/auth/session";
import { getRequestSession } from "@/server/auth/session";
import { isSameOriginRequest } from "@/server/security/csrf";
import { checkRateLimit } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/sanitize";

type GuardResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

export async function requireRolesRead(
  request: Request,
  allowedRoles: readonly UserRole[]
): Promise<GuardResult> {
  const session = await getRequestSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthenticated" }, { status: 401 }),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, session };
}

export async function requireRolesMutation(
  request: Request,
  allowedRoles: readonly UserRole[],
  bucket: string,
  limit = 60
): Promise<GuardResult> {
  if (!isSameOriginRequest(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cross-origin request blocked" },
        { status: 403 }
      ),
    };
  }

  const readCheck = await requireRolesRead(request, allowedRoles);
  if (!readCheck.ok) return readCheck;

  const rl = checkRateLimit({
    key: `${bucket}:${getClientIp(request)}`,
    limit,
    windowMs: 60 * 1000,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      ),
    };
  }

  return readCheck;
}

export async function requireAdminRead(request: Request): Promise<GuardResult> {
  return requireRolesRead(request, ["admin"]);
}

export async function requireAdminMutation(
  request: Request,
  bucket: string,
  limit = 60
): Promise<GuardResult> {
  return requireRolesMutation(request, ["admin"], bucket, limit);
}

export async function requireHrOrAdminRead(
  request: Request
): Promise<GuardResult> {
  return requireRolesRead(request, ["admin", "hr"]);
}

export async function requireHrOrAdminMutation(
  request: Request,
  bucket: string,
  limit = 60
): Promise<GuardResult> {
  return requireRolesMutation(request, ["admin", "hr"], bucket, limit);
}

export async function requireHrPermissionMutation(
  request: Request,
  module: HrPermissionModule,
  action: HrPermissionAction,
  bucket: string,
  limit = 60
): Promise<GuardResult> {
  const result = await requireRolesMutation(
    request,
    ["admin", "hr"],
    bucket,
    limit
  );
  if (!result.ok) return result;

  if (
    result.session.role === "hr" &&
    !hasHrPermission(result.session.email, result.session.role, module, action)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `You do not have ${action} permission for ${module}. Ask an administrator to grant access.`,
        },
        { status: 403 }
      ),
    };
  }

  return result;
}

export function handleDbError(error: unknown, fallbackMessage: string) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : typeof error === "object" &&
          error !== null &&
          "cause" in error &&
          typeof (error as { cause?: unknown }).cause === "object" &&
          (error as { cause?: { code?: unknown } }).cause !== null
        ? String((error as { cause: { code?: unknown } }).cause.code)
        : "";

  if (code === "23505") {
    return NextResponse.json(
      { error: "A record with this unique value already exists." },
      { status: 409 }
    );
  }
  if (code === "22P02") {
    return NextResponse.json({ error: "Invalid input format." }, { status: 400 });
  }
  if (code === "23503") {
    return NextResponse.json(
      { error: "Referenced record does not exist or is in use." },
      { status: 409 }
    );
  }

  console.error("[admin-api]", fallbackMessage, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
