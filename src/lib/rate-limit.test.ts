import { beforeEach, describe, expect, it } from "vitest";

import {
  checkRateLimit,
  checkRateLimitAsync,
  resetRateLimitsForTests,
} from "@/lib/rate-limit";

describe("rate limiting", () => {
  beforeEach(() => resetRateLimitsForTests());

  it("blocks requests after the configured budget", () => {
    expect(checkRateLimit("user:ai", { limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit("user:ai", { limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit("user:ai", { limit: 2, windowMs: 60_000 }).allowed).toBe(false);
  });

  it("uses the same budget through the async production entrypoint", async () => {
    expect(
      (await checkRateLimitAsync("user:revision", { limit: 1, windowMs: 60_000 })).allowed,
    ).toBe(true);
    const limited = await checkRateLimitAsync("user:revision", {
      limit: 1,
      windowMs: 60_000,
    });
    expect(limited.allowed).toBe(false);
    expect(limited.store).toBe("memory");
  });

  it("isolates auth buckets by scope and identifier", () => {
    expect(checkRateLimit("auth:login:a@example.com", { limit: 1, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit("auth:login:a@example.com", { limit: 1, windowMs: 60_000 }).allowed).toBe(false);
    expect(checkRateLimit("auth:signup:a@example.com", { limit: 1, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit("auth:login:b@example.com", { limit: 1, windowMs: 60_000 }).allowed).toBe(true);
  });
});
