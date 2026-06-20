import { NextResponse } from "next/server";

import { listFocusContext, startFocusSession } from "@/features/timer/service";
import { startFocusSessionSchema } from "@/features/timer/validation";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await listFocusContext(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = startFocusSessionSchema.parse(await request.json());
    const session = await startFocusSession(userId, payload);
    return NextResponse.json({ session: serializeForClient(session) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
