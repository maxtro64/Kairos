import { describe, expect, it } from "vitest";

import { isAllowedMutationOrigin } from "@/lib/request-security";

describe("request security", () => {
  it("allows safe reads without origin checks", () => {
    const request = new Request("https://kairos.example.com/api/notes", {
      method: "GET",
      headers: { origin: "https://evil.example.com" },
    });

    expect(isAllowedMutationOrigin(request)).toBe(true);
  });

  it("allows same-origin mutations", () => {
    const request = new Request("https://kairos.example.com/api/notes", {
      method: "POST",
      headers: { origin: "https://kairos.example.com" },
    });

    expect(isAllowedMutationOrigin(request)).toBe(true);
  });

  it("blocks cross-origin mutations", () => {
    const request = new Request("https://kairos.example.com/api/notes", {
      method: "POST",
      headers: { origin: "https://evil.example.com" },
    });

    expect(isAllowedMutationOrigin(request)).toBe(false);
  });
});
