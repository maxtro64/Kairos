import { NextResponse } from "next/server";

import { sendRevisionMessage } from "@/features/ai/revision-service";
import { sendRevisionMessageSchema } from "@/features/ai/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:revision:message", {
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const { sessionId } = await params;
    const payload = sendRevisionMessageSchema.parse(await request.json());
    const session = await sendRevisionMessage(userId, sessionId, payload.message);
    return NextResponse.json({ session });
  } catch (error) {
    return apiError(error);
  }
}
