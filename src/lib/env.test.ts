import { describe, expect, it } from "vitest";

import { validateEnv } from "@/lib/env-schema";

const baseEnv = {
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/kairos?schema=public",
  AUTH_SECRET: "development-secret-with-enough-length",
  AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

const productionBaseEnv = {
  ...baseEnv,
  DATABASE_URL: "postgresql://postgres:postgres@db.neon.tech/kairos?schema=public&sslmode=require",
  AUTH_URL: "https://kairos.example.com",
  NEXT_PUBLIC_APP_URL: "https://kairos.example.com",
};

describe("environment validation", () => {
  it("fails fast when auth bypass is enabled in production", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        APP_ENV: "production",
        AUTH_BYPASS: "true",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
      }),
    ).toThrow();
  });

  it("allows auth bypass outside production for demo mode", () => {
    expect(
      validateEnv({
        ...baseEnv,
        APP_ENV: "local",
        AUTH_BYPASS: "true",
      }).AUTH_BYPASS,
    ).toBe("true");
  });

  it("requires Redis and cron secrets for production readiness", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
      }),
    ).toThrow();
  });

  it("accepts a complete production environment", () => {
    expect(
      validateEnv({
        ...productionBaseEnv,
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
        UPSTASH_REDIS_REST_URL: "https://redis.example.com",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
        CRON_SECRET: "cron-secret-with-more-than-32-characters",
      }).APP_ENV,
    ).toBe("production");
  });

  it("requires Cloudinary specifically for production storage readiness", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        SUPABASE_URL: "https://project.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role",
        SUPABASE_STORAGE_BUCKET: "kairos-notes",
        UPSTASH_REDIS_REST_URL: "https://redis.example.com",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
        CRON_SECRET: "cron-secret-with-more-than-32-characters",
      }),
    ).toThrow();
  });

  it("requires a Gemini model name for production AI readiness", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
        UPSTASH_REDIS_REST_URL: "https://redis.example.com",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
        CRON_SECRET: "cron-secret-with-more-than-32-characters",
      }),
    ).toThrow();
  });

  it("rejects non-HTTPS production auth URLs", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        AUTH_URL: "http://kairos.example.com",
        NEXT_PUBLIC_APP_URL: "https://kairos.example.com",
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
        UPSTASH_REDIS_REST_URL: "https://redis.example.com",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
        CRON_SECRET: "cron-secret-with-more-than-32-characters",
      }),
    ).toThrow();
  });

  it("rejects weak production auth secrets", () => {
    expect(() =>
      validateEnv({
        ...productionBaseEnv,
        AUTH_SECRET: "short",
        APP_ENV: "production",
        AUTH_BYPASS: "false",
        GEMINI_API_KEY: "test-key",
        GEMINI_CHAT_MODEL: "gemini-test",
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
        CLOUDINARY_API_SECRET: "secret",
        UPSTASH_REDIS_REST_URL: "https://redis.example.com",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
        CRON_SECRET: "cron-secret-with-more-than-32-characters",
      }),
    ).toThrow();
  });
});
