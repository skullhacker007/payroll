import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidAdminLoginSlug } from "@/server/auth/admin-security";
import {
  ACCESS_COOKIE_NAME,
  getAccessCookieOptions,
  getRefreshCookieOptions,
  issueJwtPair,
  REFRESH_COOKIE_NAME,
} from "@/server/auth/session";
import { findUserByEmail } from "@/server/auth/user-store";
import { isSameOriginRequest } from "@/server/security/csrf";

const devAdminLoginSchema = z
  .object({
    slug: z.string().min(1).optional(),
  })
  .strict();

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = devAdminLoginSchema.safeParse(body ?? {});
  if (!parsed.success || (parsed.data.slug && !isValidAdminLoginSlug(parsed.data.slug))) {
    return NextResponse.json(
      { error: "Invalid credentials" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const admin = findUserByEmail("admin@agentpayroll.com");
  if (!admin || admin.role !== "admin") {
    return NextResponse.json(
      { error: "Admin account unavailable" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { accessToken, refreshToken } = issueJwtPair({
    userId: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    department: admin.department,
  });

  const response = NextResponse.json(
    {
      redirectTo: "/admin",
    },
    { headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getRefreshCookieOptions()
  );
  return response;
}
