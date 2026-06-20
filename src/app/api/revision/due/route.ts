import { NextResponse } from "next/server";

import { listRevisionDue } from "@/features/revision/service";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/revision/due", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json(await listRevisionDue(userId));
    } catch (error) {
      return apiError(error);
    }
  });
}
