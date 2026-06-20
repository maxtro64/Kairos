import { logger } from "@/lib/logger";
import { incrementRedisWindow, isRedisConfigured } from "@/lib/redis";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number },
) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      remaining: options.limit - 1,
      resetAt: now + options.windowMs,
    };
  }

  if (bucket.count >= options.limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

export async function checkRateLimitAsync(
  key: string,
  options: { limit: number; windowMs: number },
) {
  if (isRedisConfigured()) {
    try {
      const bucket = await incrementRedisWindow(`kairos:rate:${key}`, options.windowMs);
      if (bucket) {
        return {
          allowed: bucket.count <= options.limit,
          remaining: Math.max(0, options.limit - bucket.count),
          resetAt: bucket.resetAt,
          store: "redis" as const,
        };
      }
    } catch (error) {
      logger.error("Redis rate limiter unavailable", error, { key });
      if (process.env.APP_ENV === "production") {
        return {
          allowed: false,
          remaining: 0,
          resetAt: Date.now() + 30_000,
          store: "redis" as const,
        };
      }
    }
  }

  return {
    ...checkRateLimit(key, options),
    store: "memory" as const,
  };
}

export function resetRateLimitsForTests() {
  buckets.clear();
}
