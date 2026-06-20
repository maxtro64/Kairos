import type { ChallengeType, MasteryBelt } from "@/generated/prisma/client";

import { beltOrder } from "@/features/challenges/types";

export function maxBelt(a: MasteryBelt, b: MasteryBelt) {
  return beltOrder.indexOf(a) > beltOrder.indexOf(b) ? a : b;
}

export function progressForBelt(belt: MasteryBelt) {
  return Math.round((beltOrder.indexOf(belt) / (beltOrder.length - 1)) * 100);
}

export function statusForBelt(belt: MasteryBelt) {
  if (belt === "black" || belt === "red") return "mastered";
  if (belt === "purple" || belt === "blue") return "challenged";
  if (belt === "green" || belt === "orange" || belt === "yellow") return "learning";
  return "not_started";
}

export function minimumBeltForChallenge(type: ChallengeType): MasteryBelt {
  if (type === "recall") return "orange";
  if (type === "understanding") return "green";
  if (type === "application") return "blue";
  if (type === "feynman_explanation") return "purple";
  if (type === "cross_subject_connection") return "purple";
  if (type === "retention") return "red";
  return "white";
}

export function nextBeltFromEvidence(evidence: {
  recallPassed: boolean;
  understandingPassed: boolean;
  applicationPassed: boolean;
  feynmanPassed: boolean;
  crossSubjectPassed: boolean;
  retainedPassed: boolean;
}) {
  if (
    evidence.recallPassed &&
    evidence.understandingPassed &&
    evidence.applicationPassed &&
    evidence.feynmanPassed &&
    evidence.crossSubjectPassed &&
    evidence.retainedPassed
  ) {
    return "black";
  }

  if (evidence.retainedPassed) return "red";
  if (evidence.feynmanPassed || evidence.crossSubjectPassed) return "purple";
  if (evidence.applicationPassed) return "blue";
  if (evidence.understandingPassed) return "green";
  if (evidence.recallPassed) return "orange";
  return "white";
}

export function eligibleBeltFromMastery(input: {
  currentBelt: MasteryBelt;
  evidence: {
    recallPassed: boolean;
    understandingPassed: boolean;
    applicationPassed: boolean;
    feynmanPassed: boolean;
    crossSubjectPassed: boolean;
    retainedPassed: boolean;
  };
  confidenceScore: number;
  retentionScore: number;
  understandingScore: number;
  evidenceCount: number;
  weakAreaCount: number;
  recentFailedChallenge: boolean;
  hasStudyEvidence?: boolean;
}) {
  let belt: MasteryBelt = input.hasStudyEvidence ? "yellow" : "white";

  if (
    input.evidence.recallPassed &&
    input.confidenceScore >= 70 &&
    input.retentionScore >= 35 &&
    input.evidenceCount >= 2 &&
    input.weakAreaCount === 0 &&
    !input.recentFailedChallenge
  ) {
    belt = "orange";
  }
  if (
    input.evidence.recallPassed &&
    input.evidence.understandingPassed &&
    input.confidenceScore >= 75 &&
    input.retentionScore >= 40 &&
    input.understandingScore >= 65 &&
    input.evidenceCount >= 2 &&
    input.weakAreaCount === 0 &&
    !input.recentFailedChallenge
  ) {
    belt = "green";
  }
  if (
    input.evidence.applicationPassed &&
    input.confidenceScore >= 78 &&
    input.retentionScore >= 45 &&
    input.understandingScore >= 74 &&
    input.evidenceCount >= 3 &&
    input.weakAreaCount === 0 &&
    !input.recentFailedChallenge
  ) {
    belt = "blue";
  }
  if (
    (input.evidence.feynmanPassed || input.evidence.crossSubjectPassed) &&
    input.confidenceScore >= 82 &&
    input.retentionScore >= 50 &&
    input.understandingScore >= 78 &&
    input.evidenceCount >= 4 &&
    input.weakAreaCount === 0 &&
    !input.recentFailedChallenge
  ) {
    belt = "purple";
  }
  if (
    input.evidence.retainedPassed &&
    input.retentionScore >= 75 &&
    input.confidenceScore >= 80 &&
    input.understandingScore >= 70 &&
    input.evidenceCount >= 3 &&
    input.weakAreaCount === 0 &&
    !input.recentFailedChallenge
  ) {
    belt = "red";
  }
  if (
    input.evidenceCount >= 4 &&
    input.evidence.retainedPassed &&
    input.confidenceScore >= 90 &&
    input.understandingScore >= 85 &&
    input.weakAreaCount <= 1 &&
    !input.recentFailedChallenge
  ) {
    belt = "black";
  }

  return maxBelt(input.currentBelt, belt);
}
