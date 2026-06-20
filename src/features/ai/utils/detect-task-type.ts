import type { TaskType } from "@/features/ai/prompts/subject-routing";

export function detectTaskType(message: string, explicitTaskType?: string): TaskType {
  if (explicitTaskType) {
    const allowed: TaskType[] = [
      "friendly_revision",
      "coding_help",
      "debugging",
      "math_reasoning",
      "physics_reasoning",
      "long_context_summary",
      "challenge_generation",
      "challenge_evaluation",
      "flashcard_generation",
      "roadmap_generation",
      "concept_linking",
      "general_chat",
    ];
    if (allowed.includes(explicitTaskType as TaskType)) return explicitTaskType as TaskType;
  }

  if (/\b(fix|debug|error|bug|hydration|stack trace|not working)\b/i.test(message)) {
    return "debugging";
  }
  if (/\b(code|implement|function|component|api|sql query|program)\b/i.test(message)) {
    return "coding_help";
  }
  if (/\b(evaluate my answer|grade my answer|did i pass|belt|challenge evaluation)\b/i.test(message)) {
    return "challenge_evaluation";
  }
  if (/\b(create challenge|generate challenge|test me|quiz me)\b/i.test(message)) {
    return "challenge_generation";
  }
  if (/\b(flashcard|anki|quick card)\b/i.test(message)) {
    return "flashcard_generation";
  }
  if (/\b(summarize|30-page|large pdf|long context|entire notes|big notes)\b/i.test(message)) {
    return "long_context_summary";
  }
  if (/\b(connect|link concepts|cross-topic|same idea)\b/i.test(message)) {
    return "concept_linking";
  }
  if (/\b(derive|prove|matrix|probability|calculus|logic|algorithm)\b/i.test(message)) {
    return "math_reasoning";
  }
  if (/\b(force|momentum|energy|electric|quantum|physics)\b/i.test(message)) {
    return "physics_reasoning";
  }
  if (/\b(revise|refresh|explain|teach me|from my notes)\b/i.test(message)) {
    return "friendly_revision";
  }

  return "general_chat";
}
