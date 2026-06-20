import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { getCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { checkRateLimit, checkRateLimitAsync } from "@/lib/rate-limit";
import { isAllowedMutationOrigin } from "@/lib/request-security";

export async function requireUserId() {
  return getCurrentUserId();
}

export function apiMutationGuard(request: Request) {
  if (isAllowedMutationOrigin(request)) return null;
  return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
}

export function apiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "Invalid request payload", issues: error.flatten() },
      { status: 400 },
    );
  }

  if (error instanceof Error && error.message.includes("not found")) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  logger.error("API request failed", error);
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}

export function apiRateLimit(
  userId: string,
  scope: string,
  options = { limit: 20, windowMs: 60_000 },
) {
  const result = checkRateLimit(`${scope}:${userId}`, options);
  if (result.allowed) return null;

  const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Too many requests. Try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
      },
    },
  );
}

export async function apiRateLimitAsync(
  userId: string,
  scope: string,
  options = { limit: 20, windowMs: 60_000 },
) {
  const result = await checkRateLimitAsync(`${scope}:${userId}`, options);
  if (result.allowed) return null;

  const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Too many requests. Try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-RateLimit-Store": result.store,
      },
    },
  );
}

export async function withApiTiming<T>(
  route: string,
  operation: () => Promise<T>,
) {
  const startedAt = performance.now();
  try {
    const result = await operation();
    logger.info("API request completed", {
      route,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return result;
  } catch (error) {
    logger.error("API request failed", error, {
      route,
      durationMs: Math.round(performance.now() - startedAt),
    });
    throw error;
  }
}
