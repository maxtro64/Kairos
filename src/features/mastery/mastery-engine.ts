import type { ChallengeType, MasteryBelt, MasteryRecord } from "@/generated/prisma/client";

import { applyChallengeEvidence, evidenceDiversityCount } from "@/features/mastery/evidence-policy";
import { eligibleBeltFromMastery } from "@/features/mastery/belt-policy";
import { calculateChallengeConfidence, isReliablePass } from "@/features/mastery/confidence-engine";
import { evidenceTypeForChallenge } from "@/features/mastery/mastery-types";
import { calculateRetention, qualifiesForRetentionCheck } from "@/features/mastery/retention-engine";
import { calculateUnderstandingScore as calculateEvidenceUnderstandingScore } from "@/features/mastery/understanding-model";

export type ChallengeEvaluationForMastery = {
  score: number;
  passed: boolean;
  confidenceScore?: number | null;
  failedAreas: string[];
  evidenceGenerated: string[];
  weakConcepts?: string[];
  failedAttempts?: number;
};

export function calculateUnderstandingScore(input: {
  confidenceScore: number;
  retentionScore: number;
  score: number;
  evidenceCount: number;
  failedAreas: string[];
  challengeDifficulty?: number;
  revisionSuccessRate?: number;
  sessionQualityAverage?: number;
  weakAreaRecurrence?: number;
  challengeFailureRate?: number;
  conceptAgeDays?: number;
  daysSinceLastEvidence?: number | null;
  retentionOverdue?: boolean;
}) {
  return calculateEvidenceUnderstandingScore({
    confidenceScore: input.confidenceScore,
    retentionScore: input.retentionScore,
    challengeSuccessRate: input.score >= 70 ? 100 : 0,
    averageChallengeScore: input.score,
    averageChallengeDifficulty: input.challengeDifficulty ?? 3,
    evidenceDiversityCount: input.evidenceCount,
    revisionSuccessRate: input.revisionSuccessRate ?? 50,
    sessionQualityAverage: input.sessionQualityAverage ?? 3,
    weakAreaRecurrence: input.weakAreaRecurrence ?? input.failedAreas.length,
    challengeFailureRate: input.challengeFailureRate ?? (input.score >= 70 ? 0 : 100),
    conceptAgeDays: input.conceptAgeDays ?? 0,
    daysSinceLastEvidence: input.daysSinceLastEvidence ?? 0,
    retentionOverdue: input.retentionOverdue,
  });
}

export function evaluateMasteryProgress(input: {
  record: MasteryRecord;
  challengeType: ChallengeType;
  challengeCreatedAt: Date;
  expectedEvidence: string[];
  evaluation: ChallengeEvaluationForMastery;
  now?: Date;
}) {
  const confidenceScore = calculateChallengeConfidence({
    score: input.evaluation.score,
    aiConfidence: input.evaluation.confidenceScore,
    evidenceGenerated: input.evaluation.evidenceGenerated,
    expectedEvidence: input.expectedEvidence,
    failedAreas: input.evaluation.failedAreas,
    type: input.challengeType,
    failedAttempts: input.evaluation.failedAttempts,
    weakAreaCount: input.evaluation.weakConcepts?.length ?? 0,
    lastEvidenceAt: input.record.lastChallengeAt,
    now: input.now,
  });
  const reliablePass = isReliablePass({
    passed: input.evaluation.passed,
    score: input.evaluation.score,
    confidenceScore,
    evidenceGenerated: input.evaluation.evidenceGenerated,
    expectedEvidence: input.expectedEvidence,
  });

  const evidence = applyChallengeEvidence(
    {
      recallPassed: input.record.recallPassed,
      understandingPassed: input.record.understandingPassed,
      applicationPassed: input.record.applicationPassed,
      feynmanPassed: input.record.feynmanPassed,
      crossSubjectPassed: input.record.crossSubjectPassed,
      retainedPassed: input.record.retainedPassed,
    },
    input.challengeType,
    reliablePass,
  );

  const retainedPassed =
    evidence.retainedPassed ||
    qualifiesForRetentionCheck({
      challengeType: input.challengeType,
      challengeCreatedAt: input.challengeCreatedAt,
      reliablePass,
      recallPassed: evidence.recallPassed,
      understandingPassed: evidence.understandingPassed,
    });
  const finalEvidence = { ...evidence, retainedPassed };
  const evidenceCount = evidenceDiversityCount(finalEvidence);
  const retention = calculateRetention({
    currentRetentionScore: input.record.retentionScore,
    hasDelayedRetentionEvidence: retainedPassed,
    lastEvidenceAt: reliablePass ? input.challengeCreatedAt : input.record.lastChallengeAt,
    now: input.now,
  });
  const retentionScore = retention.retentionScore;
  const understandingScore = calculateUnderstandingScore({
    confidenceScore,
    retentionScore,
    score: input.evaluation.score,
    evidenceCount,
    failedAreas: input.evaluation.failedAreas,
    weakAreaRecurrence: input.evaluation.weakConcepts?.length ?? input.evaluation.failedAreas.length,
    challengeFailureRate: reliablePass ? 0 : 100,
    daysSinceLastEvidence: input.record.lastChallengeAt
      ? ((input.now ?? new Date()).getTime() - input.record.lastChallengeAt.getTime()) / 86_400_000
      : null,
    retentionOverdue: retention.retentionStatus === "overdue",
  });
  const weakAreaCount = input.evaluation.weakConcepts?.length ?? input.evaluation.failedAreas.length;
  const recentFailedChallenge = !reliablePass || input.evaluation.failedAreas.length > 0;
  const belt = reliablePass
    ? eligibleBeltFromMastery({
        currentBelt: input.record.belt as MasteryBelt,
        evidence: finalEvidence,
        confidenceScore,
        retentionScore,
        understandingScore,
        evidenceCount,
        weakAreaCount,
        recentFailedChallenge,
      })
    : input.record.belt;
  const needsRevision =
    !reliablePass ||
    confidenceScore < 65 ||
    retention.retentionStatus === "due" ||
    retention.retentionStatus === "overdue" ||
    weakAreaCount >= 2;
  const revisionNeed = {
    needsRevision,
    reason: !reliablePass
      ? "Challenge answer did not produce reliable evidence."
      : confidenceScore < 65
        ? "Confidence dropped below the safe mastery threshold."
        : retention.retentionStatus === "due" || retention.retentionStatus === "overdue"
          ? "Retention proof is due."
          : weakAreaCount >= 2
            ? "Weak areas repeated in the latest proof attempt."
            : "No revision needed.",
    priority: !reliablePass ? 90 : retention.retentionStatus === "overdue" ? 85 : weakAreaCount >= 2 ? 75 : 50,
    dueAt: !reliablePass ? new Date() : retention.nextRevisionAt,
    recommendedAction: !reliablePass
      ? "challenge_retry"
      : retention.retentionStatus === "due" || retention.retentionStatus === "overdue"
        ? "retention_check"
        : confidenceScore < 65
          ? "guided_revision"
          : "quick_refresh",
  } as const;

  return {
    belt,
    confidenceScore,
    retentionScore,
    understandingScore,
    reliablePass,
    evidenceCount,
    retentionStatus: retention.retentionStatus,
    nextRevisionAt: retention.nextRevisionAt,
    revisionNeed,
    nextVerificationAt:
      reliablePass && belt !== "black" ? retention.nextVerificationAt : input.record.nextVerificationAt,
    evidence: reliablePass
      ? input.evaluation.evidenceGenerated.map((item) => ({
          type: evidenceTypeForChallenge[input.challengeType],
          evidence: item,
          confidenceContribution: Math.max(1, Math.round(confidenceScore / 10)),
          conceptTags: input.evaluation.weakConcepts ?? [],
        }))
      : [],
    updates: {
      ...finalEvidence,
      belt,
      confidenceScore,
      retentionScore,
      understandingScore,
      evidenceCount,
      nextVerificationAt:
        reliablePass && belt !== "black" ? retention.nextVerificationAt : input.record.nextVerificationAt,
      lastRetentionCheckAt:
        input.challengeType === "retention"
          ? (input.now ?? new Date())
          : input.record.lastRetentionCheckAt,
      lastChallengeAt: input.now ?? new Date(),
    },
  };
}
