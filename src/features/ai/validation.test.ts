import { describe, expect, it } from "vitest";

import {
  aiRevisionResponseSchema,
  sendRevisionMessageSchema,
} from "@/features/ai/validation";

describe("AI revision validation", () => {
  it("limits user messages before they reach the AI provider", () => {
    expect(sendRevisionMessageSchema.safeParse({ message: " " }).success).toBe(false);
    expect(
      sendRevisionMessageSchema.safeParse({ message: "Explain my note" }).success,
    ).toBe(true);
  });

  it("requires AI responses to include a recall question and summary", () => {
    const result = aiRevisionResponseSchema.safeParse({
      reply: "Think of gradients as a direction arrow.",
      concept: "gradient",
      confidenceLevel: 68,
      understandingLevel: 72,
      keyConcepts: ["direction", "steepest increase"],
      explanation: "A gradient points in the direction of steepest increase.",
      analogy: "It is like a compass for steepness.",
      commonMistake: "Treating the gradient as the answer instead of a direction.",
      recallQuestion: "What does the gradient point toward?",
      expectedAnswer: "It should mention direction and steepest increase.",
      practiceTask: "Draw a small surface and mark which way the value increases fastest.",
      challengeRecommendation: "Try an application challenge next.",
      revisionPriority: 82,
      conceptTags: ["gradient"],
      analogiesUsed: ["direction arrow"],
      summaryDraft: "Gradient revised with direction analogy.",
    });

    expect(result.success).toBe(true);
  });
});
