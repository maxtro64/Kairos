import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "kairos",
    environment: process.env.APP_ENV ?? "local",
    uptimeSeconds: Math.round(process.uptime()),
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.RENDER_GIT_COMMIT ?? null,
    timestamp: new Date().toISOString(),
  });
}
