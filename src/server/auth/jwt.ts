import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@/lib/validators/auth";

export const JWT_ISSUER = "agentpayroll";
export const JWT_AUDIENCE = "agentpayroll-web";

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 15; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type JwtTokenType = "access" | "refresh";

export interface JwtClaims {
  sub: string; // userId
  email: string;
  name: string;
  role: UserRole;
  department: string;
  typ: JwtTokenType;
  jti: string;
  iss: string;
  aud: string;
  iat: number;
  nbf: number;
  exp: number;
}

interface JwtHeader {
  alg: "HS256";
  typ: "JWT";
}

// In-memory JTI revocation list for logout & refresh rotation.
// Replace with Redis / PostgreSQL table in multi-instance production.
const globalForRevocation = globalThis as unknown as {
  __revokedJwtIds?: Map<string, number>;
};

function getRevokedMap(): Map<string, number> {
  if (!globalForRevocation.__revokedJwtIds) {
    globalForRevocation.__revokedJwtIds = new Map<string, number>();
  }
  return globalForRevocation.__revokedJwtIds;
}

function pruneRevokedTokens() {
  const now = Math.floor(Date.now() / 1000);
  const map = getRevokedMap();
  for (const [jti, exp] of map.entries()) {
    if (exp < now) map.delete(jti);
  }
}

export function revokeJwt(jti: string, exp: number) {
  pruneRevokedTokens();
  getRevokedMap().set(jti, exp);
}

export function isJwtRevoked(jti: string): boolean {
  const exp = getRevokedMap().get(jti);
  if (!exp) return false;
  if (exp < Math.floor(Date.now() / 1000)) {
    getRevokedMap().delete(jti);
    return false;
  }
  return true;
}

function getSigningSecret(tokenType: JwtTokenType): string {
  if (tokenType === "refresh") {
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (refreshSecret && refreshSecret.length >= 32) return refreshSecret;
  } else {
    const accessSecret = process.env.JWT_SECRET ?? process.env.AUTH_SECRET;
    if (accessSecret && accessSecret.length >= 32) return accessSecret;
  }

  // Fail closed in production so weak dev secrets are never used accidentally.
  if (process.env.NODE_ENV === "production") {
    const fallback = process.env.AUTH_SECRET;
    if (fallback && fallback.length >= 32) return fallback;
    throw new Error(
      `Missing required ${tokenType === "refresh" ? "JWT_REFRESH_SECRET" : "JWT_SECRET"} in production`
    );
  }

  return tokenType === "refresh"
    ? "dev-only-agentpayroll-refresh-jwt-secret-key-min-32-chars"
    : "dev-only-agentpayroll-access-jwt-secret-key-min-32-chars";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signHmacSha256(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export interface SignJwtUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
}

/**
 * Create a standards-compliant RFC 7519 HS256 JWT (access or refresh).
 */
export function signJwt(user: SignJwtUser, tokenType: JwtTokenType): string {
  const now = Math.floor(Date.now() / 1000);
  const ttl =
    tokenType === "access"
      ? ACCESS_TOKEN_TTL_SECONDS
      : REFRESH_TOKEN_TTL_SECONDS;

  const header: JwtHeader = { alg: "HS256", typ: "JWT" };
  const payload: JwtClaims = {
    sub: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    typ: tokenType,
    jti: randomBytes(16).toString("hex"),
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE,
    iat: now,
    nbf: now,
    exp: now + ttl,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = signHmacSha256(signingInput, getSigningSecret(tokenType));

  return `${signingInput}.${signature}`;
}

/**
 * Verify an RFC 7519 HS256 JWT strictly:
 * - Rejects malformed tokens, alg !== "HS256" (prevents alg:none attacks)
 * - Constant-time signature verification
 * - Checks iss, aud, nbf, exp, typ, and revocation list (jti)
 */
export function verifyJwt(
  token: string | undefined | null,
  expectedType: JwtTokenType
): JwtClaims | null {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, providedSig] = parts;
  if (!encodedHeader || !encodedPayload || !providedSig) return null;

  let header: Partial<JwtHeader>;
  try {
    header = JSON.parse(base64UrlDecode(encodedHeader)) as Partial<JwtHeader>;
  } catch {
    return null;
  }

  // Strictly block algorithm confusion (e.g. alg: "none" or RS256 downgrade)
  if (header.alg !== "HS256" || header.typ !== "JWT") {
    return null;
  }

  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const expectedSig = signHmacSha256(
    signingInput,
    getSigningSecret(expectedType)
  );

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const claims = JSON.parse(
      base64UrlDecode(encodedPayload)
    ) as Partial<JwtClaims>;

    const now = Math.floor(Date.now() / 1000);
    if (
      !claims.sub ||
      !claims.email ||
      !claims.name ||
      !claims.jti ||
      (claims.role !== "admin" &&
        claims.role !== "hr" &&
        claims.role !== "user") ||
      claims.typ !== expectedType ||
      claims.iss !== JWT_ISSUER ||
      claims.aud !== JWT_AUDIENCE ||
      typeof claims.iat !== "number" ||
      typeof claims.nbf !== "number" ||
      typeof claims.exp !== "number"
    ) {
      return null;
    }

    if (claims.nbf > now + 5) return null;
    if (claims.exp <= now) return null;
    if (isJwtRevoked(claims.jti)) return null;

    return claims as JwtClaims;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  return match ? match[1] : null;
}
