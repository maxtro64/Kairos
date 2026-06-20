import { NextResponse } from "next/server";

import { generateChallengeFromDoubt } from "@/features/doubts/service";
import { generateDoubtChallengeSchema } from "@/features/doubts/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ doubtId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:doubt:challenge", {
    limit: 8,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const [{ doubtId }, body] = await Promise.all([params, request.json().catch(() => ({}))]);
    const payload = generateDoubtChallengeSchema.parse(body);
    return NextResponse.json(await generateChallengeFromDoubt(userId, doubtId, payload.type));
  } catch (error) {
    return apiError(error);
  }
}
