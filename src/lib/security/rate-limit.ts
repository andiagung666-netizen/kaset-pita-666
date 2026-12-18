export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __kp666RateLimitBuckets?: Map<string, BucketEntry>;
};

const buckets =
  globalForRateLimit.__kp666RateLimitBuckets ??
  (globalForRateLimit.__kp666RateLimitBuckets = new Map<string, BucketEntry>());

export function resetRateLimiterForTests() {
  buckets.clear();
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || existing.resetAtMs <= nowMs) {
    buckets.set(key, { count: 1, resetAtMs: nowMs + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAtMs - nowMs) / 1000)
      ),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  };
}

export function extractClientIp(request: Request): string {
  // Prefer platform-verified proxy headers that clients cannot spoof behind
  // Vercel or Cloudflare. Do not trust arbitrary client-injected X-Forwarded-For
  // chains when no trusted proxy header is present.
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0]?.trim() || "unknown";
  }

  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) {
    return cfIp.trim() || "unknown";
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim() || "unknown";
  }

  // Fallback for direct/local requests: ignore untrusted spoofable
  // x-forwarded-for rotation so attackers cannot bypass rate limits by
  // randomizing the header.
  return "direct";
}
