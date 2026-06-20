import { describe, expect, it, vi } from "vitest";

import { completeMissionStep } from "./client";

describe("completeMissionStep", () => {
  it("posts the exact mission step id", async () => {
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify({ mission: { progress: 45 } }), { status: 200 }),
    ) as unknown as typeof fetch;

    const result = await completeMissionStep("challenge:abc123", fetcher);

    expect(fetcher).toHaveBeenCalledWith("/api/mission/complete-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepId: "challenge:abc123" }),
    });
    expect(result.mission?.progress).toBe(45);
  });

  it("surfaces mission completion failures without hiding the cause", async () => {
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify({ error: "Mission not active" }), { status: 404 }),
    ) as unknown as typeof fetch;

    await expect(completeMissionStep("revision:concept-a", fetcher)).rejects.toThrow(
      "Mission not active",
    );
  });
});
