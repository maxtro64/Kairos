import { NextResponse } from "next/server";

import { processDueBackgroundJobs } from "@/lib/jobs/background-jobs";
import { isCronAuthorized } from "@/lib/cron-auth";

export async function POST(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDueBackgroundJobs();
  return NextResponse.json({
    status: "ok",
    ...result,
    timestamp: new Date().toISOString(),
  });
}

export async function GET(request: Request) {
  return POST(request);
}
