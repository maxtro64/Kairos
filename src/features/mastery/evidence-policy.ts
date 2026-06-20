import type { ChallengeType, EvidenceType } from "@/generated/prisma/client";

export type MasteryEvidence = {
  recallPassed: boolean;
  understandingPassed: boolean;
  applicationPassed: boolean;
  feynmanPassed: boolean;
  crossSubjectPassed: boolean;
  retainedPassed: boolean;
};

export const evidencePolicy: Record<
  EvidenceType,
  {
    weight: number;
    confidenceContribution: number;
    retentionContribution: number;
    freshnessDays: number;
    confidenceCap: number;
  }
> = {
  SESSION_EVIDENCE: {
    weight: 1,
    confidenceContribution: 8,
    retentionContribution: 0,
    freshnessDays: 2,
    confidenceCap: 40,
  },
  REVISION_EVIDENCE: {
    weight: 1.4,
    confidenceContribution: 12,
    retentionContribution: 5,
    freshnessDays: 3,
    confidenceCap: 55,
  },
  RECALL_EVIDENCE: {
    weight: 2,
    confidenceContribution: 20,
    retentionContribution: 10,
    freshnessDays: 4,
    confidenceCap: 70,
  },
  UNDERSTANDING_EVIDENCE: {
    weight: 2.6,
    confidenceContribution: 28,
    retentionContribution: 14,
    freshnessDays: 5,
    confidenceCap: 80,
  },
  APPLICATION_EVIDENCE: {
    weight: 3,
    confidenceContribution: 32,
    retentionContribution: 16,
    freshnessDays: 6,
    confidenceCap: 85,
  },
  FEYNMAN_EVIDENCE: {
    weight: 3.2,
    confidenceContribution: 34,
    retentionContribution: 18,
    freshnessDays: 7,
    confidenceCap: 88,
  },
  CROSS_TOPIC_EVIDENCE: {
    weight: 3.2,
    confidenceContribution: 34,
    retentionContribution: 18,
    freshnessDays: 7,
    confidenceCap: 88,
  },
  RETENTION_EVIDENCE: {
    weight: 4,
    confidenceContribution: 38,
    retentionContribution: 35,
    freshnessDays: 10,
    confidenceCap: 100,
  },
};

export function evidenceTypeForChallengeType(type: ChallengeType): EvidenceType {
  if (type === "recall") return "RECALL_EVIDENCE";
  if (type === "understanding") return "UNDERSTANDING_EVIDENCE";
  if (type === "application") return "APPLICATION_EVIDENCE";
  if (type === "feynman_explanation") return "FEYNMAN_EVIDENCE";
  if (type === "cross_subject_connection") return "CROSS_TOPIC_EVIDENCE";
  return "RETENTION_EVIDENCE";
}

export function confidenceCapForEvidence(types: EvidenceType[]) {
  if (types.length === 0) return 0;
  const uniqueTypes = [...new Set(types)];
  const maxPolicyCap = Math.max(...uniqueTypes.map((type) => evidencePolicy[type].confidenceCap));
  const hasRetention = uniqueTypes.includes("RETENTION_EVIDENCE");
  const diversityBonus = Math.max(0, uniqueTypes.length - 1) * 3;
  return Math.min(hasRetention && uniqueTypes.length >= 4 ? 100 : maxPolicyCap, maxPolicyCap + diversityBonus);
}

export function applyTimeDecay(score: number, lastEvidenceAt: Date | null, now = new Date()) {
  if (!lastEvidenceAt) return Math.max(0, Math.round(score * 0.65));
  const ageDays = Math.max(0, (now.getTime() - lastEvidenceAt.getTime()) / 86_400_000);
  const decay = Math.min(35, Math.floor(ageDays / 3) * 4);
  return Math.max(0, score - decay);
}

export function applyChallengeEvidence(
  current: MasteryEvidence,
  type: ChallengeType,
  reliablePass: boolean,
) {
  const next = { ...current };
  if (!reliablePass) return next;

  if (type === "recall") next.recallPassed = true;
  if (type === "understanding") next.understandingPassed = true;
  if (type === "application") next.applicationPassed = true;
  if (type === "feynman_explanation") next.feynmanPassed = true;
  if (type === "cross_subject_connection") next.crossSubjectPassed = true;
  if (type === "retention") next.retainedPassed = true;

  return next;
}

export function evidenceDiversityCount(evidence: MasteryEvidence) {
  return [
    evidence.recallPassed,
    evidence.understandingPassed,
    evidence.applicationPassed,
    evidence.feynmanPassed,
    evidence.crossSubjectPassed,
    evidence.retainedPassed,
  ].filter(Boolean).length;
}
