import type { ProviderId } from "@/features/ai/providers/ai-provider.interface";

export type SubjectId =
  | "coding"
  | "mathematics"
  | "physics"
  | "chemistry"
  | "biology"
  | "computer_networks"
  | "dbms"
  | "operating_systems"
  | "dsa"
  | "web_development"
  | "ai_ml"
  | "general_revision"
  | "exam_prep"
  | "notes_summary";

export type TaskType =
  | "friendly_revision"
  | "coding_help"
  | "debugging"
  | "math_reasoning"
  | "physics_reasoning"
  | "long_context_summary"
  | "challenge_generation"
  | "challenge_evaluation"
  | "flashcard_generation"
  | "roadmap_generation"
  | "concept_linking"
  | "general_chat";

export type RoutedModel = {
  provider: ProviderId;
  modelRole:
    | "qwen_general"
    | "deepseek_coder"
    | "deepseek_reasoner"
    | "kimi_long_context"
     | "gemini_fallback"
    | "ollama_local"
    | "openrouter_fallback";
  reason: string;
};

export function routeModel(subject: SubjectId, taskType: TaskType): RoutedModel {
  if (
    taskType === "friendly_revision" ||
    taskType === "challenge_generation" ||
    taskType === "roadmap_generation" ||
    taskType === "long_context_summary" ||
    subject === "notes_summary"
  ) {
    return {
      provider: "gemini",
      modelRole: "gemini_fallback",
      reason: "Revision, generation, roadmap, and summary tasks prefer Gemini Flash for speed.",
    };
  }

  if (taskType === "coding_help" || taskType === "debugging") {
    return {
      provider: "deepseek",
      modelRole: "deepseek_coder",
      reason: "Coding and debugging requests are routed to DeepSeek Coder.",
    };
  }

  if (
    taskType === "challenge_evaluation" ||
    taskType === "math_reasoning" ||
    taskType === "physics_reasoning" ||
    taskType === "concept_linking"
  ) {
    return {
      provider: "deepseek",
      modelRole: "deepseek_reasoner",
      reason: "Reasoning-heavy tasks need strict evaluation and stepwise logic.",
    };
  }

  return {
    provider: "gemini",
    modelRole: "gemini_fallback",
    reason: "Default Kairos study chat prefers Gemini Flash, with OpenRouter fallback.",
  };
}
