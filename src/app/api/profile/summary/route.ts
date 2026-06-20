import { NextResponse } from "next/server";

import { getProfileSummary } from "@/features/profile/service";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/profile/summary", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json(await getProfileSummary(userId));
    } catch (error) {
      return apiError(error);
    }
  });
}
