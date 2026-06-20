import { NextResponse } from "next/server";

import { updateDoubt } from "@/features/doubts/service";
import { updateDoubtSchema } from "@/features/doubts/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ doubtId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { doubtId } = await params;
    const payload = updateDoubtSchema.parse(await request.json());
    const doubt = await updateDoubt(userId, doubtId, payload);
    return NextResponse.json({ doubt });
  } catch (error) {
    return apiError(error);
  }
}
