import { NextResponse } from "next/server";

import { aiHelpRequestSchema } from "@/features/ai/ai-help-dto";
import { AiHelpService } from "@/features/ai/ai-help-service";
import { apiError, apiRateLimitAsync, requireUserId, withApiTiming } from "@/lib/api";

const aiHelpService = new AiHelpService();

export async function POST(request: Request) {
  return withApiTiming("POST /api/ai/help", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = await apiRateLimitAsync(userId, "ai-help", {
      limit: 15,
      windowMs: 60_000,
    });
    if (limited) return limited;

    try {
      const payload = aiHelpRequestSchema.parse(await request.json());
      return NextResponse.json(await aiHelpService.help(userId, payload));
    } catch (error) {
      return apiError(error);
    }
  });
}
