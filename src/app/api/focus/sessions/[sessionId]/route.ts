import { NextResponse } from "next/server";

import { updateFocusSession } from "@/features/timer/service";
import { updateFocusSessionSchema } from "@/features/timer/validation";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

type Params = { params: Promise<{ sessionId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { sessionId } = await params;
    const payload = updateFocusSessionSchema.parse(await request.json());
    const session = await updateFocusSession(userId, sessionId, payload);
    return NextResponse.json({ session: serializeForClient(session) });
  } catch (error) {
    return apiError(error);
  }
}
