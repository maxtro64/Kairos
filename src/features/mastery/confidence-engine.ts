import type { ChallengeType } from "@/generated/prisma/client";

import {
  applyTimeDecay,
  confidenceCapForEvidence,
  evidenceTypeForChallengeType,
} from "@/features/mastery/evidence-policy";

export function calculateChallengeConfidence(input: {
  score: number;
  aiConfidence?: number | null;
  evidenceGenerated: string[];
  expectedEvidence: string[];
  failedAreas: string[];
  type: ChallengeType;
  previousEvidenceTypes?: ReturnType<typeof evidenceTypeForChallengeType>[];
  failedAttempts?: number;
  weakAreaCount?: number;
  lastEvidenceAt?: Date | null;
  now?: Date;
}) {
  const expected = Math.max(input.expectedEvidence.length, 1);
  const evidenceCoverage = Math.min(input.evidenceGenerated.length / expected, 1);
  const scoreWeight = input.score * 0.55;
  const modelWeight = (input.aiConfidence ?? 60) * 0.25;
  const evidenceWeight = evidenceCoverage * 20;
  const penalty =
    input.failedAreas.length * 6 +
    (input.failedAttempts ?? 0) * 5 +
    (input.weakAreaCount ?? 0) * 3;
  const typeBonus =
    input.type === "application" ||
    input.type === "feynman_explanation" ||
    input.type === "cross_subject_connection"
      ? 4
      : 0;

  const raw = Math.max(
    0,
    Math.min(100, Math.round(scoreWeight + modelWeight + evidenceWeight + typeBonus - penalty)),
  );
  const evidenceTypes = [
    ...(input.previousEvidenceTypes ?? []),
    evidenceTypeForChallengeType(input.type),
  ];
  const capped = Math.min(raw, confidenceCapForEvidence(evidenceTypes));
  return applyTimeDecay(capped, input.lastEvidenceAt ?? new Date(), input.now);
}

export function isReliablePass(input: {
  passed: boolean;
  score: number;
  confidenceScore: number;
  evidenceGenerated: string[];
  expectedEvidence: string[];
}) {
  if (!input.passed) return false;
  if (input.score < 70) return false;
  if (input.confidenceScore < 70) return false;
  return input.evidenceGenerated.length >= Math.min(2, input.expectedEvidence.length);
}
