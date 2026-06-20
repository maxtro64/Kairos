import type { ChallengeType, EvidenceType, MasteryBelt } from "@/generated/prisma/client";

export const evidenceTypeForChallenge: Record<ChallengeType, EvidenceType> = {
  recall: "RECALL_EVIDENCE",
  understanding: "UNDERSTANDING_EVIDENCE",
  application: "APPLICATION_EVIDENCE",
  cross_subject_connection: "CROSS_TOPIC_EVIDENCE",
  feynman_explanation: "FEYNMAN_EVIDENCE",
  retention: "RETENTION_EVIDENCE",
};

export type EvidenceDraft = {
  type: EvidenceType;
  evidence: string;
  confidenceContribution: number;
  conceptTags?: string[];
};

export type MasteryDecision = {
  belt: MasteryBelt;
  reliablePass: boolean;
  confidenceScore: number;
  retentionScore: number;
  understandingScore: number;
  evidenceCount: number;
  nextVerificationAt: Date | null;
  evidence: EvidenceDraft[];
};
