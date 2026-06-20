import { describe, expect, it } from "vitest";

import { authSchema } from "@/features/auth/validation";

describe("auth validation", () => {
  it("accepts a valid signup payload", () => {
    expect(
      authSchema.safeParse({
        name: "Arjun",
        email: "arjun@example.com",
        password: "strongpass123",
      }).success,
    ).toBe(true);
  });

  it("rejects weak passwords and invalid emails", () => {
    expect(
      authSchema.safeParse({
        name: "A",
        email: "not-an-email",
        password: "short",
      }).success,
    ).toBe(false);
  });
});
