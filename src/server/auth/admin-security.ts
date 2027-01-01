import { createHash, timingSafeEqual } from "node:crypto";

function safeEqualSecret(provided: string, expected: string): boolean {
  const providedDigest = createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

/**
 * Secret URL slug for the hidden admin sign-in portal (/access/<slug>).
 * Required in every environment; there is no built-in default. Returns null
 * (fail closed) when ADMIN_LOGIN_SLUG is unset or shorter than 12 characters.
 */
export function getAdminLoginSlug(): string | null {
  const configured = process.env.ADMIN_LOGIN_SLUG?.trim();
  return configured && configured.length >= 12 ? configured : null;
}

/**
 * Secondary passkey required for administrator sign-in. Required in every
 * environment; returns null (fail closed) when ADMIN_ACCESS_KEY is unset or
 * shorter than 12 characters.
 */
export function getAdminAccessKey(): string | null {
  const configured = process.env.ADMIN_ACCESS_KEY?.trim();
  return configured && configured.length >= 12 ? configured : null;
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
