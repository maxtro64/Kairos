import { NextResponse } from "next/server";

import {
  listRevisionContext,
  startRevisionSession,
} from "@/features/ai/revision-service";
import { startRevisionSchema } from "@/features/ai/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await listRevisionContext(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:revision:start", {
    limit: 12,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const payload = startRevisionSchema.parse(await request.json());
    const session = await startRevisionSession(userId, payload);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
