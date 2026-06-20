import { describe, expect, it } from "vitest";

import { evaluateStructuredChallenge } from "@/features/challenges/challenge-evaluator";
import { generateStructuredChallenge } from "@/features/challenges/challenge-generator";

const context = {
  hierarchy: {
    goal: "QA Goal",
    roadmap: "QA Roadmap",
    task: "QA Task",
    subtask: "Recursion",
  },
  understandingLevel: {
    status: "learning" as const,
    progress: 40,
    mastery: null,
  },
  notes: [
    {
      title: "Recursion note",
      template: "concept_note" as const,
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      relevanceRank: 1,
      excerpt: "Recursion solves a problem by using smaller versions of the same problem.",
    },
  ],
  weakAreaPriority: {
    weakAreas: ["base case"],
    evidenceGaps: ["base case explanation"],
    lowConfidenceConcepts: [],
    prioritySignals: [],
    recommendedChallenge: "Easy Challenge",
    recentFailures: [],
  },
  sessionHistory: {
    totalSessions: 1,
    averageQuality: 4,
    confusionCount: 0,
    recent: [],
  },
  doubts: [],
  previousMemory: {
    summaries: [],
    conceptTags: [],
    previousAnalogies: [],
  },
  challengeHistory: [],
};

describe("challenge AI fallback", () => {
  it("generates a usable challenge without an AI provider key", async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const challenge = await generateStructuredChallenge(context, "recall");

    expect(challenge.title).toContain("Recall");
    expect(challenge.prompt.length).toBeGreaterThan(20);
    expect(challenge.expectedEvidence.length).toBeGreaterThanOrEqual(2);
    expect(challenge.rubric.length).toBeGreaterThanOrEqual(2);

    process.env.GEMINI_API_KEY = previousKey;
  });

  it("evaluates a submitted answer without an AI provider key", async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const result = await evaluateStructuredChallenge({
      context,
      challengePrompt: "Explain recursion with an example.",
      expectedEvidence: ["own words", "concrete example", "reasoning"],
      rubric: [
        {
          criterion: "Own-word explanation",
          required: true,
          points: 35,
          evidenceExpected: "Clear explanation in the student's own words",
        },
        {
          criterion: "Concrete example",
          required: true,
          points: 30,
          evidenceExpected: "A relevant example connected to the concept",
        },
        {
          criterion: "Reasoning",
          required: true,
          points: 35,
          evidenceExpected: "Shows why the idea works, not just what it is",
        },
      ],
      minimumPassingScore: 70,
      answer:
        "Recursion means solving a problem by breaking it into smaller versions of itself. For example, a factorial calls the same rule on a smaller number because each result depends on the previous smaller result.",
      type: "recall",
    });

    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.feedback).toContain("Good");
    expect(result.rubricResults.length).toBe(3);

    process.env.GEMINI_API_KEY = previousKey;
  });
});
