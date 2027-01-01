import { cookies } from "next/headers";
import { io } from "next/cache";
import type { UserRole } from "@/lib/validators/auth";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  extractBearerToken,
  REFRESH_TOKEN_TTL_SECONDS,
  revokeJwt,
  signJwt,
  verifyJwt,
  type JwtClaims,
} from "./jwt";

export const ACCESS_COOKIE_NAME = "ap_access_jwt";
export const REFRESH_COOKIE_NAME = "ap_refresh_jwt";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  jti: string;
  exp: number;
}

function claimsToSession(claims: JwtClaims): SessionPayload {
  return {
    userId: claims.sub,
    email: claims.email,
    name: claims.name,
    role: claims.role,
    department: claims.department,
    jti: claims.jti,
    exp: claims.exp,
  };
}

export function issueJwtPair(user: {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
}): { accessToken: string; refreshToken: string } {
  return {
    accessToken: signJwt(user, "access"),
    refreshToken: signJwt(user, "refresh"),
  };
}

export function getAccessCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  };
}

export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  };
}

export function getClearCookieOptions(path: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path,
    maxAge: 0,
  };
}

export function revokeSessionToken(token: string | undefined | null, typ: "access" | "refresh") {
  const claims = verifyJwt(token, typ);
  if (claims) {
    revokeJwt(claims.jti, claims.exp);
  }
}

/**
 * Reads & strictly verifies the current user's Access JWT from HttpOnly cookie.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) return null;
  await io();
  const claims = verifyJwt(token, "access");
  return claims ? claimsToSession(claims) : null;
}

/**
 * Verifies an Access JWT for API routes: accepts either Authorization: Bearer <jwt>
 * or the HttpOnly access cookie.
 */
export async function getRequestSession(
  request: Request
): Promise<SessionPayload | null> {
  const bearer = extractBearerToken(request);
  if (bearer) {
    const claims = verifyJwt(bearer, "access");
    return claims ? claimsToSession(claims) : null;
  }
  return getSession();
}
