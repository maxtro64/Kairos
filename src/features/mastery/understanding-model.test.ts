import { describe, expect, it } from "vitest";

import {
  calculateUnderstandingScore,
  conceptHealth,
  detectWeakConcepts,
  generateRevisionNeed,
  predictConceptRisk,
} from "@/features/mastery/understanding-model";

const strongEvidence = {
  confidenceScore: 88,
  retentionScore: 84,
  challengeSuccessRate: 92,
  averageChallengeScore: 90,
  averageChallengeDifficulty: 4,
  evidenceDiversityCount: 5,
  revisionSuccessRate: 82,
  sessionQualityAverage: 4.5,
  weakAreaRecurrence: 0,
  challengeFailureRate: 0,
  conceptAgeDays: 10,
  daysSinceLastEvidence: 1,
};

describe("understanding model", () => {
  it("increases understanding after strong diverse evidence", () => {
    const score = calculateUnderstandingScore(strongEvidence);

    expect(score).toBeGreaterThanOrEqual(80);
    expect(conceptHealth(score)).toBe("green");
  });

  it("drops understanding when failures and weak areas repeat", () => {
    const score = calculateUnderstandingScore({
      ...strongEvidence,
      confidenceScore: 52,
      retentionScore: 48,
      averageChallengeScore: 55,
      challengeSuccessRate: 30,
      evidenceDiversityCount: 1,
      weakAreaRecurrence: 3,
      challengeFailureRate: 70,
    });

    expect(score).toBeLessThan(40);
    expect(conceptHealth(score)).toBe("red");
  });

  it("applies decay when evidence is old and retention is overdue", () => {
    const fresh = calculateUnderstandingScore(strongEvidence);
    const stale = calculateUnderstandingScore({
      ...strongEvidence,
      daysSinceLastEvidence: 24,
      conceptAgeDays: 80,
      retentionOverdue: true,
    });

    expect(stale).toBeLessThan(fresh);
  });

  it("detects weak concepts from failures, confusion, and low scores", () => {
    const [weak] = detectWeakConcepts([
      {
        concept: "recursion",
        failedChallenges: 2,
        confusionFlags: 1,
        confidenceScore: 42,
        retentionScore: 44,
        repeatedRevisionNeed: 1,
      },
    ]);

    expect(weak.concept).toBe("recursion");
    expect(weak.severity).toBeGreaterThan(70);
    expect(weak.recommendation).toContain("guided revision");
  });

  it("generates revision needs from challenge failure and retention due", () => {
    const dueAt = new Date("2026-05-31T00:00:00.000Z");
    const need = generateRevisionNeed({
      concept: "normalization",
      confidenceScore: 58,
      retentionScore: 45,
      understandingScore: 52,
      failedChallenges: 1,
      weakSeverity: 80,
      nextRevisionAt: dueAt,
      now: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(need.priority).toBeGreaterThan(50);
    expect(need.reason).toBe("recent challenge failure");
    expect(need.dueAt).toEqual(dueAt);
  });

  it("predicts concept risk from negative trends and revision gaps", () => {
    expect(
      predictConceptRisk({
        confidenceTrend: -20,
        retentionTrend: -15,
        challengeFailures: 2,
        daysSinceRevision: 18,
        understandingScore: 46,
      }),
    ).toBe("High");

    expect(
      predictConceptRisk({
        confidenceTrend: 5,
        retentionTrend: 3,
        challengeFailures: 0,
        daysSinceRevision: 2,
        understandingScore: 86,
      }),
    ).toBe("Low");
  });
});
