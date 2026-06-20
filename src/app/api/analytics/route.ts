import { NextResponse } from "next/server";

import { getAnalyticsDashboard } from "@/features/analytics/service";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/analytics", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json(await getAnalyticsDashboard(userId));
    } catch (error) {
      return apiError(error);
    }
  });
}
