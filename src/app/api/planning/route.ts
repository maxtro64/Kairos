import { NextResponse } from "next/server";

import { getPlanner } from "@/features/planning/service";
import { apiError, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await getPlanner(userId));
  } catch (error) {
    return apiError(error);
  }
}
