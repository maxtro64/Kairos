import { config } from "dotenv";
import { z } from "zod";

config({ path: process.env.ENV_FILE ?? ".env" });

const appEnv = process.env.APP_ENV ?? "local";
const emptyToUndefined = (value) => (value === "" ? undefined : value);
const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const baseSchema = z.object({
  APP_ENV: z.enum(["local", "development", "staging", "production"]).default("local"),
  AUTH_BYPASS: z.enum(["true", "false"]).default("false"),
  DATABASE_URL: z.string().url(),
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: z.string().url(),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  GOOGLE_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().optional()),
  GOOGLE_CLIENT_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  GEMINI_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  GEMINI_CHAT_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  OPENROUTER_DEFAULT_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_REVISION_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_CHALLENGE_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_CHAT_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OPENROUTER_SUMMARY_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  QWEN_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  QWEN_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  QWEN_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  DEEPSEEK_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  DEEPSEEK_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  DEEPSEEK_CODER_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  DEEPSEEK_REASONER_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  KIMI_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  KIMI_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  KIMI_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  OLLAMA_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  OLLAMA_MODEL: z.preprocess(emptyToUndefined, z.string().optional()),
  AI_DEFAULT_PROVIDER: z
    .enum(["qwen", "deepseek", "kimi", "gemini", "ollama", "openrouter"])
    .default("qwen"),
  AI_ENABLE_FALLBACK: z.enum(["true", "false"]).default("true"),
  CLOUDINARY_CLOUD_NAME: z.preprocess(emptyToUndefined, z.string().optional()),
  CLOUDINARY_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  CLOUDINARY_API_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  SUPABASE_STORAGE_BUCKET: z.preprocess(emptyToUndefined, z.string().optional()),
  UPSTASH_REDIS_REST_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  UPSTASH_REDIS_REST_TOKEN: z.preprocess(emptyToUndefined, z.string().optional()),
  CRON_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  SENTRY_DSN: z.preprocess(emptyToUndefined, z.string().url().optional()),
  LOG_LEVEL: z
    .preprocess(emptyToUndefined, z.enum(["debug", "info", "warn", "error"]).optional())
    .default("info"),
});

const productionSchema = baseSchema
  .extend({
    APP_ENV: z.literal("production"),
  })
  .superRefine((value, context) => {
    if (!value.DATABASE_URL.includes("sslmode=require")) {
      context.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "Production DATABASE_URL must include sslmode=require.",
      });
    }

    if (value.AUTH_URL.includes("localhost") || value.AUTH_URL.includes("127.0.0.1")) {
      context.addIssue({
        code: "custom",
        path: ["AUTH_URL"],
        message: "AUTH_URL must use the deployed production URL.",
      });
    }

    if (!isHttpsUrl(value.AUTH_URL)) {
      context.addIssue({
        code: "custom",
        path: ["AUTH_URL"],
        message: "AUTH_URL must use HTTPS in production.",
      });
    }

    if (
      value.NEXT_PUBLIC_APP_URL.includes("localhost") ||
      value.NEXT_PUBLIC_APP_URL.includes("127.0.0.1")
    ) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_APP_URL"],
        message: "NEXT_PUBLIC_APP_URL must use the deployed production URL.",
      });
    }

    if (!isHttpsUrl(value.NEXT_PUBLIC_APP_URL)) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_APP_URL"],
        message: "NEXT_PUBLIC_APP_URL must use HTTPS in production.",
      });
    }

    if (value.AUTH_BYPASS === "true") {
      context.addIssue({
        code: "custom",
        path: ["AUTH_BYPASS"],
        message: "AUTH_BYPASS must be false in production.",
      });
    }

    if (!value.GEMINI_API_KEY) {
      context.addIssue({
        code: "custom",
        path: ["GEMINI_API_KEY"],
        message: "Production requires GEMINI_API_KEY.",
      });
    }

    if (!value.GEMINI_CHAT_MODEL) {
      context.addIssue({
        code: "custom",
        path: ["GEMINI_CHAT_MODEL"],
        message: "Production requires GEMINI_CHAT_MODEL.",
      });
    }

    if (!value.CLOUDINARY_CLOUD_NAME || !value.CLOUDINARY_API_KEY || !value.CLOUDINARY_API_SECRET) {
      context.addIssue({
        code: "custom",
        path: ["CLOUDINARY_CLOUD_NAME"],
        message: "Production requires Cloudinary storage configuration.",
      });
    }

    if (!value.UPSTASH_REDIS_REST_URL || !value.UPSTASH_REDIS_REST_TOKEN) {
      context.addIssue({
        code: "custom",
        path: ["UPSTASH_REDIS_REST_URL"],
        message: "Production requires Upstash Redis REST configuration.",
      });
    }

    if (!value.CRON_SECRET || value.CRON_SECRET.length < 32) {
      context.addIssue({
        code: "custom",
        path: ["CRON_SECRET"],
        message: "Production requires a CRON_SECRET with at least 32 characters.",
      });
    }
  });

const result = (appEnv === "production" ? productionSchema : baseSchema).safeParse({
  ...process.env,
  APP_ENV: appEnv,
});

if (!result.success) {
  console.error("Environment validation failed:");
  console.error(JSON.stringify(result.error.flatten(), null, 2));
  process.exit(1);
}

console.log(`Environment validation passed for APP_ENV=${appEnv}`);
