import { NextResponse } from "next/server";

import { markFocusWeakArea } from "@/features/timer/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { sessionId } = await params;
    const subtask = await markFocusWeakArea(userId, sessionId);
    return NextResponse.json({ subtask });
  } catch (error) {
    return apiError(error);
  }
}
