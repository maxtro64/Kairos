import { NextResponse } from "next/server";

import { getTodayMission } from "@/features/mission/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({ mission: serializeForClient(await getTodayMission(userId)) });
  } catch (error) {
    return apiError(error);
  }
}
