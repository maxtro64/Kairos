import { NextResponse } from "next/server";

import { startRevisionFromHub } from "@/features/revision/service";
import { startRevisionHubSchema } from "@/features/revision/validation";
import { apiError, apiRateLimitAsync, requireUserId, withApiTiming } from "@/lib/api";

export async function POST(request: Request) {
  return withApiTiming("POST /api/revision/start", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const limited = await apiRateLimitAsync(userId, "ai:revision:start", {
      limit: 12,
      windowMs: 60_000,
    });
    if (limited) return limited;

    try {
      const payload = startRevisionHubSchema.parse(await request.json());
      const session = await startRevisionFromHub(userId, payload);
      return NextResponse.json({ session }, { status: 201 });
    } catch (error) {
      return apiError(error);
    }
  });
}
