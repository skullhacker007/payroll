interface RateLimitEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, RateLimitEntry>;
};

function getBuckets(): Map<string, RateLimitEntry> {
  if (!globalForRateLimit.__rateLimitBuckets) {
    globalForRateLimit.__rateLimitBuckets = new Map<string, RateLimitEntry>();
  }
  return globalForRateLimit.__rateLimitBuckets;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window in-memory rate limiter to mitigate brute-force and DoS attacks.
 * For multi-instance production deployments, back this with Redis.
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const cutoff = now - params.windowMs;
  const buckets = getBuckets();

  const existing = buckets.get(params.key);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= params.limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + params.windowMs - now) / 1000)
    );
    buckets.set(params.key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  buckets.set(params.key, { timestamps: recent });

  if (buckets.size > 500) {
    for (const [k, entry] of buckets.entries()) {
      const latest = entry.timestamps[entry.timestamps.length - 1] ?? 0;
      if (latest <= cutoff) buckets.delete(k);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - recent.length),
    retryAfterSeconds: 0,
  };
}
