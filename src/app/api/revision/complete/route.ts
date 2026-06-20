import { NextResponse } from "next/server";

import { completeRevisionSession } from "@/features/revision/service";
import { completeRevisionSchema } from "@/features/revision/validation";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function POST(request: Request) {
  return withApiTiming("POST /api/revision/complete", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const payload = completeRevisionSchema.parse(await request.json());
      const session = await completeRevisionSession(userId, payload.sessionId);
      return NextResponse.json({ session });
    } catch (error) {
      return apiError(error);
    }
  });
}
