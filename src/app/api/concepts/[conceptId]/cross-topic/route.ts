import { NextResponse } from "next/server";

import { createCrossTopicRevision } from "@/features/concepts/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ conceptId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { conceptId } = await params;
    return NextResponse.json({
      revision: await createCrossTopicRevision(userId, conceptId),
    });
  } catch (error) {
    return apiError(error);
  }
}
