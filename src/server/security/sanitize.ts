const ALLOWED_REDIRECT_PREFIXES = ["/admin", "/hr", "/user", "/login", "/"] as const;

/**
 * Strip ASCII control characters, null bytes, and angle-bracket HTML tags
 * as defense-in-depth against XSS and log/header injection.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

/**
 * Prevent Open Redirect vulnerabilities by strictly allowing only relative
 * internal paths on our known portal routes.
 */
export function safeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/"
): string {
  if (!candidate || typeof candidate !== "string") return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  const matchesAllowed = ALLOWED_REDIRECT_PREFIXES.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`)
  );
  return matchesAllowed ? trimmed : fallback;
}

/**
 * Extract best-effort client IP for rate limiting.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown-ip";
}
