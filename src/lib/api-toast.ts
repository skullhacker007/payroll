export interface ApiErrorBody {
  error?: unknown;
  issues?: Record<string, string[] | undefined>;
}

const MAX_MESSAGE_LENGTH = 180;

function sanitizeMessage(raw: string): string {
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, MAX_MESSAGE_LENGTH);
}

/**
 * Safely extract a user-facing message from an API error payload.
 * Never exposes non-string objects, stack traces, or oversized payloads.
 */
export function parseApiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const body = payload as ApiErrorBody;
  if (body.issues && typeof body.issues === "object") {
    for (const messages of Object.values(body.issues)) {
      if (Array.isArray(messages) && typeof messages[0] === "string") {
        const cleaned = sanitizeMessage(messages[0]);
        if (cleaned) return cleaned;
      }
    }
  }

  if (typeof body.error === "string") {
    const cleaned = sanitizeMessage(body.error);
    if (cleaned) return cleaned;
  }

  return fallback;
}
