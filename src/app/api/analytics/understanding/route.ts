import { NextResponse } from "next/server";

import { recordUnderstandingRating } from "@/features/analytics/service";
import { understandingRatingSchema } from "@/features/analytics/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = understandingRatingSchema.parse(await request.json());
    const snapshot = await recordUnderstandingRating(userId, payload);
    return NextResponse.json({ snapshot }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
