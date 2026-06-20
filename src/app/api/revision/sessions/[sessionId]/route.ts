import { NextResponse } from "next/server";

import { getRevisionSession } from "@/features/ai/revision-service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { sessionId } = await params;
    const session = await getRevisionSession(userId, sessionId);
    if (!session) {
      return NextResponse.json({ error: "Revision session not found" }, { status: 404 });
    }
    return NextResponse.json({ session });
  } catch (error) {
    return apiError(error);
  }
}
