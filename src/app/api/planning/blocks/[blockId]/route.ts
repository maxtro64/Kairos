import { NextResponse } from "next/server";

import { updateStudyBlock } from "@/features/planning/service";
import { updateStudyBlockSchema } from "@/features/planning/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ blockId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { blockId } = await params;
    const payload = updateStudyBlockSchema.parse(await request.json());
    const block = await updateStudyBlock(userId, blockId, {
      ...payload,
      scheduledDate: payload.scheduledDate ? new Date(payload.scheduledDate) : undefined,
    });
    return NextResponse.json({ block });
  } catch (error) {
    return apiError(error);
  }
}
