import { describe, expect, it } from "vitest";
import { z } from "zod";

import { vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { apiError, apiRateLimit } from "@/lib/api";
import { resetRateLimitsForTests } from "@/lib/rate-limit";

describe("API hardening helpers", () => {
  it("returns structured validation errors", async () => {
    const result = apiError(
      z.object({ title: z.string().min(1) }).safeParse({ title: "" }).error,
    );

    expect(result.status).toBe(400);
    await expect(result.json()).resolves.toMatchObject({
      error: "Invalid request payload",
    });
  });

  it("returns 429 when a user exceeds an endpoint budget", async () => {
    resetRateLimitsForTests();

    expect(apiRateLimit("user-1", "ai:test", { limit: 1, windowMs: 60_000 })).toBeNull();
    const limited = apiRateLimit("user-1", "ai:test", {
      limit: 1,
      windowMs: 60_000,
    });

    expect(limited?.status).toBe(429);
    await expect(limited?.json()).resolves.toMatchObject({
      error: "Too many requests. Try again shortly.",
    });
  });
});
