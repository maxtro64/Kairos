import type { ChallengeType } from "@/generated/prisma/client";

import { applyTimeDecay } from "@/features/mastery/evidence-policy";

export function qualifiesForRetentionCheck(input: {
  challengeType: ChallengeType;
  challengeCreatedAt: Date;
  reliablePass: boolean;
  recallPassed: boolean;
  understandingPassed: boolean;
}) {
  const ageHours = (Date.now() - input.challengeCreatedAt.getTime()) / 36e5;
  return (
    input.reliablePass &&
    ageHours >= 72 &&
    input.recallPassed &&
    input.understandingPassed &&
    input.challengeType === "retention"
  );
}

export function nextVerificationDate(from = new Date()) {
  const next = new Date(from);
  next.setDate(next.getDate() + 3);
  return next;
}

export type RetentionStatus = "fresh" | "weakening" | "due" | "overdue";

export function calculateRetention(input: {
  currentRetentionScore: number;
  hasDelayedRetentionEvidence: boolean;
  lastEvidenceAt: Date | null;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const base = input.hasDelayedRetentionEvidence
    ? Math.max(input.currentRetentionScore, 80)
    : Math.min(input.currentRetentionScore, 55);
  const retentionScore = applyTimeDecay(base, input.lastEvidenceAt, now);
  const ageDays = input.lastEvidenceAt
    ? (now.getTime() - input.lastEvidenceAt.getTime()) / 86_400_000
    : Number.POSITIVE_INFINITY;
  const retentionStatus: RetentionStatus =
    ageDays <= 2 ? "fresh" : ageDays <= 5 ? "weakening" : ageDays <= 10 ? "due" : "overdue";

  const nextRevisionAt = new Date(now);
  nextRevisionAt.setDate(now.getDate() + (retentionStatus === "fresh" ? 3 : 1));
  const nextVerificationAt = nextVerificationDate(now);

  return { retentionScore, retentionStatus, nextRevisionAt, nextVerificationAt };
}
