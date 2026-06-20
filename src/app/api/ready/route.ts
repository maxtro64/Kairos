import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { checkRedisConnection } from "@/lib/redis";
import { validateEnv } from "@/lib/env-schema";
import { checkAiConfig, checkStorageConfig } from "@/lib/readiness";

type ReadinessStatus = "unknown" | "ok" | "failed" | "unavailable" | "not_configured";

function isProduction() {
  return process.env.APP_ENV === "production";
}

export async function GET() {
  const checks: Record<"env" | "database" | "redis" | "storage" | "ai", ReadinessStatus> = {
    env: "unknown",
    database: "unknown",
    redis: "unknown",
    storage: "unknown",
    ai: "unknown",
  };

  try {
    validateEnv({
      ...process.env,
      APP_ENV: process.env.APP_ENV ?? "local",
    });
    checks.env = "ok";

    checks.storage = checkStorageConfig() ? "ok" : "not_configured";
    checks.ai = checkAiConfig() ? "ok" : "not_configured";

    const redis = await checkRedisConnection();
    checks.redis = redis.configured ? (redis.ok ? "ok" : "unavailable") : "not_configured";

    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";

    const productionDependencyMissing =
      isProduction() &&
      (checks.redis !== "ok" || checks.storage !== "ok" || checks.ai !== "ok");

    if (productionDependencyMissing) {
      return NextResponse.json(
        {
          status: "not_ready",
          checks,
          timestamp: new Date().toISOString(),
        },
        { status: 503 },
      );
    }

    return NextResponse.json({
      status: "ready",
      checks,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (checks.env === "unknown") checks.env = "failed";
    if (checks.database === "unknown") checks.database = "unavailable";
    if (checks.storage === "unknown") {
      checks.storage = checkStorageConfig() ? "ok" : "not_configured";
    }
    if (checks.ai === "unknown") {
      checks.ai = checkAiConfig() ? "ok" : "not_configured";
    }
    if (checks.redis === "unknown") {
      const redis = await checkRedisConnection();
      checks.redis = redis.configured ? (redis.ok ? "ok" : "unavailable") : "not_configured";
    }
    return NextResponse.json(
      {
        status: "not_ready",
        checks,
        error: error instanceof Error ? error.message : "readiness check failed",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
