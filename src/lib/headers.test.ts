import { describe, expect, it } from "vitest";

import nextConfig from "../../next.config";

describe("security headers", () => {
  it("disables the Next powered-by header", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("sets core browser hardening headers", async () => {
    const headers = await nextConfig.headers?.();
    const values = headers?.[0]?.headers ?? [];
    const headerNames = values.map((header) => header.key);

    expect(headerNames).toContain("Content-Security-Policy");
    expect(headerNames).toContain("X-Frame-Options");
    expect(headerNames).toContain("X-Content-Type-Options");
    expect(headerNames).toContain("Referrer-Policy");
    expect(headerNames).toContain("Permissions-Policy");
  });
});
