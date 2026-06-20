import { describe, expect, it } from "vitest";

import { isCronAuthorized } from "@/lib/cron-auth";

describe("cron authorization", () => {
  it("rejects requests when the cron secret is missing", () => {
    const request = new Request("https://kairos.example.com/api/cron/jobs");
    expect(isCronAuthorized(request, undefined)).toBe(false);
  });

  it("rejects requests with the wrong secret", () => {
    const request = new Request("https://kairos.example.com/api/cron/jobs", {
      headers: { authorization: "Bearer wrong-secret" },
    });

    expect(isCronAuthorized(request, "cron-secret-with-more-than-32-characters")).toBe(false);
  });

  it("accepts requests with the valid cron secret", () => {
    const secret = "cron-secret-with-more-than-32-characters";
    const request = new Request("https://kairos.example.com/api/cron/jobs", {
      headers: { authorization: `Bearer ${secret}` },
    });

    expect(isCronAuthorized(request, secret)).toBe(true);
  });
});
