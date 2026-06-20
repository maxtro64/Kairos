import { describe, expect, it } from "vitest";

import { rankRevisionSignals } from "@/features/ai/context-builder";
import { createFallbackRevision } from "@/features/ai/revision-service";
import type { RevisionContext } from "@/features/ai/context-builder";

const context: RevisionContext = {
  hierarchy: {
    goal: "ML",
    roadmap: "Neural nets",
    task: "Backprop",
    subtask: "Gradients",
  },
  understandingLevel: { status: "needs_revision", progress: 42, mastery: null },
  weakAreaPriority: {
    weakAreas: ["gradient direction"],
    evidenceGaps: ["Explain why the sign changes"],
    lowConfidenceConcepts: [
      {
        tag: "gradient",
        label: "gradient",
        confidenceScore: 38,
        understandingScore: 41,
        retentionScore: 30,
        nextRevisionAt: new Date("2026-05-30T00:00:00.000Z"),
        retentionDue: true,
      },
    ],
    prioritySignals: [
      {
        type: "failed_challenge",
        label: "gradient direction",
        priority: 100,
        reason: "Failed understanding challenge",
      },
    ],
    recommendedChallenge: "Retention Challenge",
    recentFailures: [],
  },
  notes: [
    {
      title: "Gradient note",
      template: "concept_note",
      updatedAt: new Date("2026-05-31T00:00:00.000Z"),
      relevanceRank: 3,
      excerpt: "Gradient points toward steepest increase.",
    },
  ],
  sessionHistory: {
    totalSessions: 1,
    averageQuality: 2,
    confusionCount: 1,
    recent: [],
  },
  doubts: [
    {
      title: "Why does the sign flip?",
      description: "I keep mixing up gradient descent direction.",
      status: "open",
      conceptTags: ["gradient"],
      updatedAt: new Date("2026-05-31T00:00:00.000Z"),
    },
  ],
  previousMemory: {
    summaries: [],
    conceptTags: [],
    previousAnalogies: [],
  },
  challengeHistory: [],
};

describe("AI revision mentor logic", () => {
  it("prioritizes failed challenges over recent context", () => {
    const ranked = rankRevisionSignals([
      { type: "recent_note", label: "latest note", priority: 10, reason: "recent" },
      {
        type: "failed_challenge",
        label: "missed proof",
        priority: 20,
        reason: "failed",
      },
      {
        type: "retention_due",
        label: "old concept",
        priority: 30,
        reason: "due",
      },
    ]);

    expect(ranked[0].type).toBe("failed_challenge");
    expect(ranked[1].type).toBe("retention_due");
  });

  it("builds a nonblank fallback mentor response from local context", () => {
    const fallback = createFallbackRevision(context);

    expect(fallback.concept).toBe("gradient");
    expect(fallback.challengeRecommendation).toBe("Retention Challenge");
    expect(fallback.recallQuestion).toContain("gradient");
    expect(fallback.practiceSet?.mcq.options).toHaveLength(4);
    expect(fallback.practiceTask).toContain("Teach-back:");
    expect(fallback.practiceTask).toContain("Application:");
    expect(fallback.revisionPriority).toBeGreaterThanOrEqual(80);
  });
});
