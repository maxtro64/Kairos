import { NextResponse } from "next/server";

import { saveRevisionSummary } from "@/features/ai/revision-service";
import { saveRevisionSummarySchema } from "@/features/ai/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { sessionId } = await params;
    const payload = saveRevisionSummarySchema.parse(await request.json());
    const session = await saveRevisionSummary(userId, sessionId, payload.summary);
    return NextResponse.json({ session });
  } catch (error) {
    return apiError(error);
  }
}
