import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { createGoal, listGoalTrees } from "@/features/roadmap/service";
import { goalCreateSchema } from "@/features/roadmap/validation";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({ goals: await listGoalTrees(userId) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = goalCreateSchema.parse(await request.json());
    const goal = await createGoal(userId, {
      ...payload,
      deadline: payload.deadline ? new Date(payload.deadline) : null,
    });
    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
