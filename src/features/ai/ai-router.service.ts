import type { AIProvider } from "@/features/ai/providers/ai-provider.interface";
import { GeminiProvider } from "@/features/ai/providers/gemini.provider";
import { createDeepSeekCoderProvider, createDeepSeekReasonerProvider } from "@/features/ai/providers/deepseek.provider";
import { createKimiProvider } from "@/features/ai/providers/kimi.provider";
import { OllamaProvider } from "@/features/ai/providers/ollama.provider";
import { createOpenRouterProvider } from "@/features/ai/providers/openrouter.provider";
import { createQwenProvider } from "@/features/ai/providers/qwen.provider";
import { routeModel, type RoutedModel, type SubjectId, type TaskType } from "@/features/ai/prompts/subject-routing";

export type ModelOverride = "auto" | "qwen" | "deepseek" | "kimi" | "gemini" | "ollama" | "openrouter";

type ProviderPlan = {
  routed: RoutedModel;
  primary: AIProvider;
  fallbacks: AIProvider[];
  maxTokens: number;
};

function providerForRoute(routed: RoutedModel): AIProvider {
  if (routed.modelRole === "deepseek_coder") return createDeepSeekCoderProvider();
  if (routed.modelRole === "deepseek_reasoner") return createDeepSeekReasonerProvider();
  if (routed.provider === "kimi") return createKimiProvider();
  if (routed.provider === "gemini") return new GeminiProvider();
  if (routed.provider === "ollama") return new OllamaProvider();
  if (routed.provider === "openrouter") return createOpenRouterProvider();
  return createQwenProvider();
}

function manualRoute(modelOverride: Exclude<ModelOverride, "auto">): RoutedModel {
  if (modelOverride === "deepseek") {
    return {
      provider: "deepseek",
      modelRole: "deepseek_reasoner",
      reason: "Manual override selected DeepSeek.",
    };
  }
  if (modelOverride === "kimi") {
    return {
      provider: "kimi",
      modelRole: "kimi_long_context",
      reason: "Manual override selected Kimi.",
    };
  }
  if (modelOverride === "gemini") {
    return {
      provider: "gemini",
      modelRole: "gemini_fallback",
      reason: "Manual override selected Gemini.",
    };
  }
  if (modelOverride === "ollama") {
    return {
      provider: "ollama",
      modelRole: "ollama_local",
      reason: "Manual override selected local Ollama.",
    };
  }
  if (modelOverride === "openrouter") {
    return {
      provider: "openrouter",
      modelRole: "openrouter_fallback",
      reason: "Manual override selected OpenRouter.",
    };
  }
  return {
    provider: "qwen",
    modelRole: "qwen_general",
    reason: "Manual override selected Qwen.",
  };
}

function tokenLimitForTask(taskType: TaskType) {
  if (taskType === "friendly_revision") return 1200;
  if (taskType === "challenge_generation") return 1000;
  if (taskType === "challenge_evaluation") return 800;
  if (taskType === "long_context_summary") return 500;
  if (taskType === "roadmap_generation") return 1000;
  return 700;
}

function fallbackProvidersForTask(routed: RoutedModel, taskType: TaskType): AIProvider[] {
  const openRouter = createOpenRouterProvider(taskType);
  const gemini = new GeminiProvider();
  const qwen = createQwenProvider();
  const deepSeekReasoner = createDeepSeekReasonerProvider();
  const ollama = new OllamaProvider();

  const providers =
    taskType === "challenge_evaluation" || taskType === "concept_linking"
      ? [gemini, openRouter, ollama]
      : taskType === "coding_help" || taskType === "debugging"
        ? [openRouter, gemini, ollama]
        : taskType === "challenge_generation"
          ? [openRouter, deepSeekReasoner, ollama]
          : taskType === "friendly_revision" ||
              taskType === "long_context_summary" ||
              taskType === "roadmap_generation"
            ? [openRouter, qwen, ollama]
            : [openRouter, gemini, ollama];

  return providers.filter((provider, index, allProviders) => {
    if (provider.name === routed.provider) return false;
    return allProviders.findIndex((candidate) => candidate.name === provider.name) === index;
  });
}

export class AiRouterService {
  createPlan(input: {
    subject: SubjectId;
    taskType: TaskType;
    modelOverride?: ModelOverride;
  }): ProviderPlan {
    const routed =
      input.modelOverride && input.modelOverride !== "auto"
        ? manualRoute(input.modelOverride)
        : routeModel(input.subject, input.taskType);

    const fallbackProviders = fallbackProvidersForTask(routed, input.taskType);

    return {
      routed,
      primary: providerForRoute(routed),
      fallbacks: process.env.AI_ENABLE_FALLBACK === "false" ? [] : fallbackProviders,
      maxTokens: tokenLimitForTask(input.taskType),
    };
  }
}
