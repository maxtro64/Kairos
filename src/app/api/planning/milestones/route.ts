import { NextResponse } from "next/server";

import { createMilestone } from "@/features/planning/service";
import { createMilestoneSchema } from "@/features/planning/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = createMilestoneSchema.parse(await request.json());
    const milestone = await createMilestone(userId, {
      ...payload,
      dueDate: new Date(payload.dueDate),
    });
    return NextResponse.json({ milestone }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
