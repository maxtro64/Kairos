import { NextResponse } from "next/server";

import { getAchievements } from "@/features/achievements/badge-engine";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/achievements", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json({ badges: await getAchievements(userId) });
    } catch (error) {
      return apiError(error);
    }
  });
}
