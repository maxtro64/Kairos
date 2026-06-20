import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { AiRouterService, type ModelOverride } from "@/features/ai/ai-router.service";
import type { ChatRequest, ChatResponse } from "@/features/ai/chat-dto";
import { buildKairosSystemPrompt } from "@/features/ai/prompts/system-prompts";
import { detectSubject } from "@/features/ai/utils/detect-subject";
import { detectTaskType } from "@/features/ai/utils/detect-task-type";
import { buildChatContext } from "@/features/ai/utils/build-context";
import { sanitizeAiInput } from "@/features/ai/utils/sanitize-ai-input";

export class AiChatService {
  private router = new AiRouterService();

  async chat(input: ChatRequest, userId?: string | null): Promise<ChatResponse> {
    const cleanMessage = sanitizeAiInput(input.message);
    const subjectDetected = detectSubject(`${cleanMessage}\n${input.notes ?? ""}`, input.subject);
    const taskTypeDetected = detectTaskType(cleanMessage, input.taskType);
    const plan = this.router.createPlan({
      subject: subjectDetected,
      taskType: taskTypeDetected,
      modelOverride: input.modelOverride as ModelOverride,
    });

    const systemPrompt = buildKairosSystemPrompt({
      userLevel: input.userLevel,
      mode: input.mode,
    });
    const context = buildChatContext(input);

    const providers = [plan.primary, ...plan.fallbacks];
    let lastError: unknown;

    for (const [index, provider] of providers.entries()) {
      try {
        const result = await provider.generateResponse({
          systemPrompt,
          userPrompt: cleanMessage,
          context,
          temperature: input.mode === "deep" ? 0.35 : 0.5,
          maxTokens: input.mode === "deep" ? Math.max(plan.maxTokens, 1200) : plan.maxTokens,
        });

        const fallbackUsed = index > 0;
        await this.logUsage({
          userId,
          provider: result.provider,
          model: result.modelUsed,
          subjectDetected,
          taskType: taskTypeDetected,
          tokensUsed: result.tokensUsed,
          fallbackUsed,
        });

        return {
          answer: result.text,
          modelUsed: result.modelUsed,
          provider: result.provider,
          subjectDetected,
          taskTypeDetected,
          fallbackUsed,
        };
      } catch (error) {
        lastError = error;
        logger.warn("AI provider failed; trying fallback", {
          provider: provider.name,
          subjectDetected,
          taskType: taskTypeDetected,
        });
      }
    }

    logger.error("All AI providers failed", lastError);
    return {
      answer:
        "The AI models are temporarily unavailable, so here is a safe Kairos fallback: review the weakest concept from your notes, explain it in your own words, then answer one recall question before trying a challenge.",
      modelUsed: "kairos-safe-fallback",
      provider: "fallback",
      subjectDetected,
      taskTypeDetected,
      fallbackUsed: true,
    };
  }

  private async logUsage(input: {
    userId?: string | null;
    provider: string;
    model: string;
    subjectDetected: string;
    taskType: string;
    tokensUsed?: number;
    fallbackUsed: boolean;
  }) {
    if (!input.userId) return;

    try {
      await prisma.aiUsageLog.create({
        data: {
          userId: input.userId,
          provider: input.provider,
          model: input.model,
          subjectDetected: input.subjectDetected,
          taskType: input.taskType,
          tokensUsed: input.tokensUsed,
          fallbackUsed: input.fallbackUsed,
        },
      });
    } catch (error) {
      logger.warn("AI usage logging failed", {
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
