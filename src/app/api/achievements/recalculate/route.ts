import { NextResponse } from "next/server";

import { recalculateAchievements } from "@/features/achievements/badge-engine";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function POST() {
  return withApiTiming("POST /api/achievements/recalculate", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json({ badges: await recalculateAchievements(userId) });
    } catch (error) {
      return apiError(error);
    }
  });
}
