import { NextResponse } from "next/server";

import { createWeeklyInsight } from "@/features/journal/service";
import { weeklyInsightSchema } from "@/features/journal/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = weeklyInsightSchema.parse(await request.json().catch(() => ({})));
    const entry = await createWeeklyInsight(
      userId,
      payload.weekStart ? new Date(payload.weekStart) : new Date(),
    );
    return NextResponse.json({ entry });
  } catch (error) {
    return apiError(error);
  }
}
