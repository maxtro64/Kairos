import { afterEach, describe, expect, it } from "vitest";

import { checkAiConfig, checkStorageConfig } from "@/lib/readiness";

const originalEnv = process.env;

describe("/api/ready configuration checks", () => {
  afterEach(() => {
    process.env = originalEnv;
  });

  it("reports AI configured only when Gemini key and model are present", () => {
    process.env = {
      ...originalEnv,
      GEMINI_API_KEY: "test-key",
      GEMINI_CHAT_MODEL: "gemini-test",
    };

    expect(checkAiConfig()).toBe(true);

    process.env = {
      ...originalEnv,
      GEMINI_API_KEY: "test-key",
      GEMINI_CHAT_MODEL: "",
    };

    expect(checkAiConfig()).toBe(false);
  });

  it("reports storage configured only when all Cloudinary values are present", () => {
    process.env = {
      ...originalEnv,
      CLOUDINARY_CLOUD_NAME: "cloud",
      CLOUDINARY_API_KEY: "key",
      CLOUDINARY_API_SECRET: "secret",
    };

    expect(checkStorageConfig()).toBe(true);

    process.env = {
      ...originalEnv,
      CLOUDINARY_CLOUD_NAME: "cloud",
      CLOUDINARY_API_KEY: "key",
      CLOUDINARY_API_SECRET: "",
    };

    expect(checkStorageConfig()).toBe(false);
  });
});
