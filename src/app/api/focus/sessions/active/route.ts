import { NextResponse } from "next/server";

import { getActiveFocusSession } from "@/features/timer/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({
      session: serializeForClient(await getActiveFocusSession(userId)),
    });
  } catch (error) {
    return apiError(error);
  }
}
