import { NextResponse } from "next/server";

import { listRevisionCompleted } from "@/features/revision/service";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/revision/completed", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json(await listRevisionCompleted(userId));
    } catch (error) {
      return apiError(error);
    }
  });
}
