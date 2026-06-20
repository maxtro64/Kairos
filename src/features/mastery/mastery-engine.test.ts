import { describe, expect, it } from "vitest";

import { progressForBelt, statusForBelt } from "@/features/mastery/belt-policy";
import { calculateChallengeConfidence } from "@/features/mastery/confidence-engine";
import {
  applyChallengeEvidence,
  evidenceDiversityCount,
} from "@/features/mastery/evidence-policy";
import { evaluateMasteryProgress } from "@/features/mastery/mastery-engine";
import {
  nextVerificationDate,
  qualifiesForRetentionCheck,
} from "@/features/mastery/retention-engine";

const baseRecord = {
  id: "mastery-1",
  userId: "user-1",
  subtaskId: "subtask-1",
  belt: "white",
  recallPassed: false,
  understandingPassed: false,
  applicationPassed: false,
  feynmanPassed: false,
  crossSubjectPassed: false,
  retainedPassed: false,
  confidenceScore: 0,
  retentionScore: 0,
  understandingScore: 0,
  evidenceCount: 0,
  lastChallengeAt: null,
  lastRetentionCheckAt: null,
  nextVerificationAt: null,
  masteryLockedUntil: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
} as const;

describe("mastery engine", () => {
  it("does not upgrade belts for low-confidence passes", () => {
    const result = evaluateMasteryProgress({
      record: baseRecord,
      challengeType: "recall",
      challengeCreatedAt: new Date(),
      expectedEvidence: ["names the idea", "explains it simply"],
      evaluation: {
        score: 72,
        passed: true,
        confidenceScore: 35,
        failedAreas: ["explanation was vague"],
        evidenceGenerated: ["names the idea"],
      },
    });

    expect(result.reliablePass).toBe(false);
    expect(result.belt).toBe("white");
  });

  it("records reliable evidence without upgrading from a single challenge pass", () => {
    const result = evaluateMasteryProgress({
      record: baseRecord,
      challengeType: "understanding",
      challengeCreatedAt: new Date(),
      expectedEvidence: ["explains why", "uses a concrete example"],
      evaluation: {
        score: 86,
        passed: true,
        confidenceScore: 88,
        failedAreas: [],
        evidenceGenerated: ["explains why", "uses a concrete example"],
      },
    });

    expect(result.reliablePass).toBe(true);
    expect(result.belt).toBe("white");
    expect(result.evidenceCount).toBe(1);
  });

  it("upgrades only after evidence, confidence, retention, and consistency align", () => {
    const result = evaluateMasteryProgress({
      record: {
        ...baseRecord,
        belt: "orange",
        recallPassed: true,
        confidenceScore: 78,
        retentionScore: 48,
        understandingScore: 68,
        evidenceCount: 1,
        lastChallengeAt: new Date(),
      },
      challengeType: "understanding",
      challengeCreatedAt: new Date(),
      expectedEvidence: ["explains why", "uses a concrete example"],
      evaluation: {
        score: 90,
        passed: true,
        confidenceScore: 92,
        failedAreas: [],
        evidenceGenerated: ["explains why", "uses a concrete example"],
      },
    });

    expect(result.reliablePass).toBe(true);
    expect(result.belt).toBe("green");
    expect(result.evidenceCount).toBe(2);
  });

  it("does not grant black belt without delayed retention evidence", () => {
    const result = evaluateMasteryProgress({
      record: {
        ...baseRecord,
        belt: "purple",
        recallPassed: true,
        understandingPassed: true,
        applicationPassed: true,
        feynmanPassed: true,
        crossSubjectPassed: true,
      },
      challengeType: "application",
      challengeCreatedAt: new Date(),
      expectedEvidence: ["applies the idea", "explains why it works"],
      evaluation: {
        score: 95,
        passed: true,
        confidenceScore: 94,
        failedAreas: [],
        evidenceGenerated: ["applies the idea", "explains why it works"],
      },
    });

    expect(result.reliablePass).toBe(true);
    expect(result.belt).toBe("purple");
    expect(result.retentionScore).toBe(0);
  });

  it("allows red belt only after delayed retention proof", () => {
    const result = evaluateMasteryProgress({
      record: {
        ...baseRecord,
        belt: "green",
        recallPassed: true,
        understandingPassed: true,
        confidenceScore: 82,
        retentionScore: 60,
        understandingScore: 78,
        evidenceCount: 2,
        lastChallengeAt: new Date(Date.now() - 80 * 60 * 60 * 1000),
      },
      challengeType: "retention",
      challengeCreatedAt: new Date(Date.now() - 80 * 60 * 60 * 1000),
      expectedEvidence: ["recalls without notes", "explains after delay"],
      evaluation: {
        score: 91,
        passed: true,
        confidenceScore: 92,
        failedAreas: [],
        evidenceGenerated: ["recalls without notes", "explains after delay"],
      },
    });

    expect(result.reliablePass).toBe(true);
    expect(result.belt).toBe("red");
    expect(result.retentionScore).toBeGreaterThanOrEqual(75);
  });

  it("creates revision need after failed challenge evidence", () => {
    const result = evaluateMasteryProgress({
      record: baseRecord,
      challengeType: "understanding",
      challengeCreatedAt: new Date(),
      expectedEvidence: ["explains why", "uses example"],
      evaluation: {
        score: 48,
        passed: false,
        confidenceScore: 45,
        failedAreas: ["why is missing"],
        weakConcepts: ["causal explanation"],
        evidenceGenerated: [],
      },
    });

    expect(result.reliablePass).toBe(false);
    expect(result.revisionNeed.needsRevision).toBe(true);
    expect(result.revisionNeed.recommendedAction).toBe("challenge_retry");
    expect(result.confidenceScore).toBeLessThan(65);
  });

  it("is deterministic for the same input", () => {
    const now = new Date("2026-05-31T00:00:00.000Z");
    const input = {
      record: baseRecord,
      challengeType: "application" as const,
      challengeCreatedAt: now,
      expectedEvidence: ["applies", "explains"],
      evaluation: {
        score: 88,
        passed: true,
        confidenceScore: 86,
        failedAreas: [],
        evidenceGenerated: ["applies", "explains"],
      },
      now,
    };

    expect(evaluateMasteryProgress(input)).toEqual(evaluateMasteryProgress(input));
  });
});

describe("confidence engine", () => {
  it("rewards evidence coverage and penalizes failed areas", () => {
    const strong = calculateChallengeConfidence({
      score: 90,
      aiConfidence: 90,
      evidenceGenerated: ["uses example", "explains why"],
      expectedEvidence: ["uses example", "explains why"],
      failedAreas: [],
      type: "application",
    });
    const weak = calculateChallengeConfidence({
      score: 90,
      aiConfidence: 90,
      evidenceGenerated: ["uses example"],
      expectedEvidence: ["uses example", "explains why"],
      failedAreas: ["why is missing", "edge case missing"],
      type: "application",
    });

    expect(strong).toBeGreaterThan(weak);
    expect(strong).toBeLessThanOrEqual(100);
  });

  it("caps confidence when evidence type is too shallow", () => {
    const recallOnly = calculateChallengeConfidence({
      score: 100,
      aiConfidence: 100,
      evidenceGenerated: ["recalls term", "defines term"],
      expectedEvidence: ["recalls term", "defines term"],
      failedAreas: [],
      type: "recall",
    });

    expect(recallOnly).toBeLessThanOrEqual(70);
  });
});

describe("retention engine", () => {
  it("requires a time delay before retention verification counts", () => {
    expect(
      qualifiesForRetentionCheck({
        challengeType: "retention",
        challengeCreatedAt: new Date(),
        reliablePass: true,
        recallPassed: true,
        understandingPassed: true,
      }),
    ).toBe(false);

    expect(
      qualifiesForRetentionCheck({
        challengeType: "retention",
        challengeCreatedAt: new Date(Date.now() - 73 * 60 * 60 * 1000),
        reliablePass: true,
        recallPassed: true,
        understandingPassed: true,
      }),
    ).toBe(true);
  });

  it("does not count early retention proof before three days", () => {
    expect(
      qualifiesForRetentionCheck({
        challengeType: "retention",
        challengeCreatedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
        reliablePass: true,
        recallPassed: true,
        understandingPassed: true,
      }),
    ).toBe(false);
  });

  it("schedules future verification", () => {
    const from = new Date("2026-05-31T00:00:00.000Z");
    expect(nextVerificationDate(from).toISOString()).toBe("2026-06-03T00:00:00.000Z");
  });
});

describe("evidence and belt policy", () => {
  it("maps evidence to belt progress without allowing color-only mastery", () => {
    const evidence = applyChallengeEvidence(
      {
        recallPassed: false,
        understandingPassed: false,
        applicationPassed: false,
        feynmanPassed: false,
        crossSubjectPassed: false,
        retainedPassed: false,
      },
      "recall",
      true,
    );

    expect(evidence.recallPassed).toBe(true);
    expect(evidenceDiversityCount(evidence)).toBe(1);
    expect(statusForBelt("orange")).toBe("learning");
    expect(progressForBelt("black")).toBe(100);
  });
});
