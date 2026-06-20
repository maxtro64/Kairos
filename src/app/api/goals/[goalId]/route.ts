import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { deleteGoal, updateGoal } from "@/features/roadmap/service";
import { goalUpdateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ goalId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { goalId } = await params;
    const payload = goalUpdateSchema.parse(await request.json());
    const goal = await updateGoal(userId, goalId, {
      ...payload,
      deadline: payload.deadline ? new Date(payload.deadline) : undefined,
    });
    return NextResponse.json({ goal });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { goalId } = await params;
    await deleteGoal(userId, goalId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
