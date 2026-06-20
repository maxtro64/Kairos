import { NextResponse } from "next/server";

import { chatRequestSchema } from "@/features/ai/chat-dto";
import { AiChatService } from "@/features/ai/ai-chat.service";
import { apiError, apiRateLimitAsync, requireUserId, withApiTiming } from "@/lib/api";
import { isAuthBypassEnabled } from "@/lib/auth-bypass";

const aiChatService = new AiChatService();

export async function POST(request: Request) {
  return withApiTiming("/api/ai/chat", async () => {
    try {
      const userId = await requireUserId();
      if (!userId && !isAuthBypassEnabled()) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const rateLimit = await apiRateLimitAsync(userId ?? "demo", "ai-chat", {
        limit: 12,
        windowMs: 60_000,
      });
      if (rateLimit) return rateLimit;

      const payload = chatRequestSchema.parse(await request.json());
      const result = await aiChatService.chat(payload, userId);
      return NextResponse.json(result);
    } catch (error) {
      return apiError(error);
    }
  });
}
