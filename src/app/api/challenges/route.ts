import { NextResponse } from "next/server";

import { generateChallenge, listChallengeArena } from "@/features/challenges/service";
import { generateChallengeSchema } from "@/features/challenges/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await listChallengeArena(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:challenge:generate", {
    limit: 10,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const payload = generateChallengeSchema.parse(await request.json());
    const challenge = await generateChallenge(userId, payload);
    return NextResponse.json({ challenge }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
