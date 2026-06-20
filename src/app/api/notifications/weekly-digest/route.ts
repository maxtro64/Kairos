import { NextResponse } from "next/server";

import { sendWeeklyDigest } from "@/features/notifications/service";
import { apiError, requireUserId } from "@/lib/api";

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await sendWeeklyDigest(userId));
  } catch (error) {
    return apiError(error);
  }
}
