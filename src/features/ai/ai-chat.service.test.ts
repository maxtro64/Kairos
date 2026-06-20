import { afterEach, describe, expect, it } from "vitest";

import { AiChatService } from "@/features/ai/ai-chat.service";

const originalEnv = process.env;

describe("AiChatService", () => {
  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns safe fallback content when every provider fails", async () => {
    process.env = {
      ...originalEnv,
      AI_ENABLE_FALLBACK: "false",
      OPENROUTER_API_KEY: "",
      GEMINI_API_KEY: "",
      QWEN_API_KEY: "",
      DEEPSEEK_API_KEY: "",
      KIMI_API_KEY: "",
    };

    const response = await new AiChatService().chat({
      message: "Help me revise arrays",
      modelOverride: "openrouter",
      userLevel: "beginner",
      mode: "quick",
    });

    expect(response.provider).toBe("fallback");
    expect(response.fallbackUsed).toBe(true);
    expect(response.answer).toContain("safe Kairos fallback");
  });
});
