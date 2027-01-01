import { createHash, timingSafeEqual } from "node:crypto";

const DEV_DEFAULT_ADMIN_LOGIN_SLUG = "vetanam-vault";
const DEV_DEFAULT_ADMIN_ACCESS_KEY = "Vetanam-Sec-2027!";

function safeEqualSecret(provided: string, expected: string): boolean {
  const providedDigest = createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

/**
 * Secret URL slug for the hidden admin sign-in portal (/access/<slug>).
 * In production, ADMIN_LOGIN_SLUG MUST be configured; otherwise fail closed.
 */
export function getAdminLoginSlug(): string | null {
  const configured = process.env.ADMIN_LOGIN_SLUG?.trim();
  if (configured && configured.length >= 12) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return DEV_DEFAULT_ADMIN_LOGIN_SLUG;
}

/**
 * Secondary server-verified passkey required for administrator sign-in.
 * In production, ADMIN_ACCESS_KEY MUST be configured; otherwise fail closed.
 */
export function getAdminAccessKey(): string | null {
  const configured = process.env.ADMIN_ACCESS_KEY?.trim();
  if (configured && configured.length >= 12) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return DEV_DEFAULT_ADMIN_ACCESS_KEY;
}

export function isValidAdminLoginSlug(candidate: string | undefined | null): boolean {
  const expected = getAdminLoginSlug();
  if (!expected || !candidate) return false;
  return safeEqualSecret(candidate.trim(), expected);
}

export function isValidAdminAccessKey(candidate: string | undefined | null): boolean {
  const expected = getAdminAccessKey();
  if (!expected || !candidate) return false;
  return safeEqualSecret(candidate, expected);
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getAdminLoginSlug() && getAdminAccessKey());
}
