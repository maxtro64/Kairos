import { logger } from "@/lib/logger";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

export function isRedisConfigured() {
  return Boolean(redisUrl && redisToken);
}

export async function checkRedisConnection() {
  if (!isRedisConfigured()) {
    return { configured: false, ok: false };
  }

  try {
    const response = await fetch(`${redisUrl}/ping`, {
      headers: {
        Authorization: `Bearer ${redisToken}`,
      },
      cache: "no-store",
    });
    return { configured: true, ok: response.ok };
  } catch (error) {
    logger.warn("Redis health check failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return { configured: true, ok: false };
  }
}

export async function incrementRedisWindow(key: string, windowMs: number) {
  if (!isRedisConfigured()) {
    return null;
  }

  const safeKey = key.replace(/[^a-zA-Z0-9:_-]/g, "_");
  const response = await fetch(`${redisUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", safeKey],
      ["PEXPIRE", safeKey, String(windowMs), "NX"],
      ["PTTL", safeKey],
    ]),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Redis rate limit check failed");
  }

  const body = (await response.json()) as Array<{ result?: unknown }>;
  const count = Number(body[0]?.result ?? 0);
  const ttlMs = Number(body[2]?.result ?? windowMs);

  return {
    count,
    resetAt: Date.now() + Math.max(0, ttlMs),
  };
}
