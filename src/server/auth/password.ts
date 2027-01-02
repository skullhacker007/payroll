import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

/**
 * Hash a plaintext password using Node.js crypto scrypt with a random salt.
 * Output format: "<saltHex>:<derivedKeyHex>"
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex || keyHex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(keyHex)) {
    return false;
  }

  const expectedKey = Buffer.from(keyHex, "hex");
  if (expectedKey.length === 0) return false;
  const derivedKey = scryptSync(password, salt, expectedKey.length);

  if (expectedKey.length !== derivedKey.length) return false;
  return timingSafeEqual(expectedKey, derivedKey);
}
