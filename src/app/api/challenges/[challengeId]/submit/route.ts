import { NextResponse } from "next/server";

import { submitChallenge } from "@/features/challenges/service";
import { submitChallengeSchema } from "@/features/challenges/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ challengeId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:challenge:submit", {
    limit: 15,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const { challengeId } = await params;
    const payload = submitChallengeSchema.parse(await request.json());
    const challenge = await submitChallenge(userId, challengeId, payload.answer);
    return NextResponse.json({ challenge });
  } catch (error) {
    return apiError(error);
  }
}
