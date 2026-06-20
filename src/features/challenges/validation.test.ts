import { describe, expect, it } from "vitest";

import {
  aiEvaluationSchema,
  submitChallengeSchema,
} from "@/features/challenges/validation";

describe("challenge validation", () => {
  it("rejects throwaway answers before evaluation", () => {
    expect(submitChallengeSchema.safeParse({ answer: "idk" }).success).toBe(false);
  });

  it("keeps AI evaluation scores inside mastery bounds", () => {
    expect(
      aiEvaluationSchema.safeParse({
        score: 101,
        passed: true,
        feedback: "Great",
        revisionSuggestion: "Keep going",
      }).success,
    ).toBe(false);
    expect(
      aiEvaluationSchema.safeParse({
        score: 82,
        passed: true,
        feedback: "Clear explanation with one small gap.",
        failedAreas: [],
        revisionSuggestion: "Review edge cases before retrying applications.",
      }).success,
    ).toBe(true);
  });
});
