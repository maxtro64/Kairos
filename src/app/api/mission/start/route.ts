import { NextResponse } from "next/server";

import { startTodayMission } from "@/features/mission/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(serializeForClient(await startTodayMission(userId)));
  } catch (error) {
    return apiError(error);
  }
}
