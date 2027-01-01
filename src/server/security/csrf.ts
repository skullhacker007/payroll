/**
 * Verify request Origin/Referer matches Host for state-changing endpoints
 * to defend against Cross-Site Request Forgery (CSRF).
 */
export function isSameOriginRequest(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      return parsedOrigin.host.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const parsedReferer = new URL(referer);
      return parsedReferer.host.toLowerCase() === host.toLowerCase();
    } catch {
      return false;
    }
  }

  // Allow non-browser server-to-server requests that carry an explicit Bearer JWT.
  if (request.headers.get("authorization")?.startsWith("Bearer ")) {
    return true;
  }

  return false;
}
