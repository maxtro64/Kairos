import { NextResponse } from "next/server";

import { sendDoubtToRevision } from "@/features/doubts/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ doubtId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { doubtId } = await params;
    return NextResponse.json(await sendDoubtToRevision(userId, doubtId));
  } catch (error) {
    return apiError(error);
  }
}
