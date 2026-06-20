import { NextResponse } from "next/server";

import { getSidebarSummary } from "@/features/layout/sidebar-service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({ summary: serializeForClient(await getSidebarSummary(userId)) });
  } catch (error) {
    return apiError(error);
  }
}
