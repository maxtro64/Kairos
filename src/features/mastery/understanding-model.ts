export type UnderstandingCategory = "Weak" | "Learning" | "Understood" | "Strong" | "Mastered";
export type ConceptHealth = "green" | "yellow" | "orange" | "red";
export type ConceptRisk = "Low" | "Medium" | "High";

export type UnderstandingWeights = {
  confidence: number;
  retention: number;
  challengePerformance: number;
  evidenceDiversity: number;
  revisionQuality: number;
  sessionQuality: number;
};

export const defaultUnderstandingWeights: UnderstandingWeights = {
  confidence: 0.3,
  retention: 0.25,
  challengePerformance: 0.2,
  evidenceDiversity: 0.1,
  revisionQuality: 0.1,
  sessionQuality: 0.05,
};

export type UnderstandingScoreInput = {
  confidenceScore: number;
  retentionScore: number;
  challengeSuccessRate: number;
  averageChallengeScore: number;
  averageChallengeDifficulty: number;
  evidenceDiversityCount: number;
  revisionSuccessRate: number;
  sessionQualityAverage: number;
  weakAreaRecurrence: number;
  challengeFailureRate: number;
  conceptAgeDays: number;
  daysSinceLastEvidence?: number | null;
  retentionOverdue?: boolean;
  weights?: Partial<UnderstandingWeights>;
};

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function normalizedWeights(partial?: Partial<UnderstandingWeights>) {
  const weights = { ...defaultUnderstandingWeights, ...partial };
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(
    Object.entries(weights).map(([key, value]) => [key, value / total]),
  ) as UnderstandingWeights;
}

export function categorizeUnderstanding(score: number): UnderstandingCategory {
  if (score <= 30) return "Weak";
  if (score <= 60) return "Learning";
  if (score <= 80) return "Understood";
  if (score <= 90) return "Strong";
  return "Mastered";
}

export function conceptHealth(score: number): ConceptHealth {
  if (score >= 80) return "green";
  if (score >= 60) return "yellow";
  if (score >= 40) return "orange";
  return "red";
}

export function calculateUnderstandingDecay(input: {
  daysSinceLastEvidence?: number | null;
  conceptAgeDays: number;
  retentionOverdue?: boolean;
  challengeFailureRate: number;
}) {
  const evidenceGap = input.daysSinceLastEvidence ?? input.conceptAgeDays;
  const gapPenalty = Math.min(18, Math.floor(Math.max(0, evidenceGap - 3) / 2) * 3);
  const agePenalty = Math.min(8, Math.floor(Math.max(0, input.conceptAgeDays - 30) / 14) * 2);
  const overduePenalty = input.retentionOverdue ? 10 : 0;
  const failurePenalty = input.challengeFailureRate >= 50 ? 6 : input.challengeFailureRate >= 30 ? 3 : 0;
  return gapPenalty + agePenalty + overduePenalty + failurePenalty;
}

export function calculateUnderstandingScore(input: UnderstandingScoreInput) {
  const weights = normalizedWeights(input.weights);
  const challengeQuality =
    input.averageChallengeScore * 0.55 +
    input.challengeSuccessRate * 0.3 +
    clamp(input.averageChallengeDifficulty * 20) * 0.15;
  const evidenceDiversityScore = clamp((input.evidenceDiversityCount / 6) * 100);
  const revisionQuality = clamp(input.revisionSuccessRate);
  const sessionQuality = clamp((input.sessionQualityAverage / 5) * 100);

  const weighted =
    input.confidenceScore * weights.confidence +
    input.retentionScore * weights.retention +
    challengeQuality * weights.challengePerformance +
    evidenceDiversityScore * weights.evidenceDiversity +
    revisionQuality * weights.revisionQuality +
    sessionQuality * weights.sessionQuality;

  const weakPenalty = Math.min(18, input.weakAreaRecurrence * 5);
  const failurePenalty = Math.min(15, input.challengeFailureRate * 0.18);
  const decayPenalty = calculateUnderstandingDecay(input);

  return clamp(Math.round(weighted - weakPenalty - failurePenalty - decayPenalty));
}

export type WeakConceptSignal = {
  concept: string;
  failedChallenges?: number;
  confusionFlags?: number;
  confidenceScore?: number | null;
  retentionScore?: number | null;
  repeatedRevisionNeed?: number;
};

export function detectWeakConcepts(signals: WeakConceptSignal[]) {
  return signals
    .map((signal) => {
      const failed = signal.failedChallenges ?? 0;
      const confusion = signal.confusionFlags ?? 0;
      const revisionNeed = signal.repeatedRevisionNeed ?? 0;
      const lowConfidence = signal.confidenceScore !== null && (signal.confidenceScore ?? 100) < 60;
      const lowRetention = signal.retentionScore !== null && (signal.retentionScore ?? 100) < 55;
      const severity = clamp(
        failed * 22 +
          confusion * 16 +
          revisionNeed * 14 +
          (lowConfidence ? 20 : 0) +
          (lowRetention ? 18 : 0),
      );
      const reasons = [
        failed > 0 ? `${failed} failed challenge${failed === 1 ? "" : "s"}` : null,
        confusion > 0 ? `${confusion} confusion flag${confusion === 1 ? "" : "s"}` : null,
        lowConfidence ? `confidence ${signal.confidenceScore}` : null,
        lowRetention ? `retention ${signal.retentionScore}` : null,
        revisionNeed > 0 ? "repeated revision need" : null,
      ].filter(Boolean);

      return {
        concept: signal.concept,
        severity,
        reason: reasons.join(", ") || "low evidence depth",
        recommendation:
          severity >= 75
            ? "Do guided revision, then a medium challenge."
            : severity >= 45
              ? "Do a quick refresh, then recall without notes."
              : "Add one more proof attempt soon.",
      };
    })
    .filter((item) => item.severity > 0)
    .sort((a, b) => b.severity - a.severity);
}

export function generateRevisionNeed(input: {
  concept: string;
  confidenceScore: number;
  retentionScore: number;
  understandingScore: number;
  failedChallenges: number;
  weakSeverity: number;
  nextRevisionAt?: Date | null;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const retentionDue = input.nextRevisionAt ? input.nextRevisionAt.getTime() <= now.getTime() : false;
  const priority = clamp(
    (100 - input.understandingScore) * 0.45 +
      (100 - input.confidenceScore) * 0.2 +
      (100 - input.retentionScore) * 0.2 +
      input.failedChallenges * 8 +
      input.weakSeverity * 0.25 +
      (retentionDue ? 12 : 0),
  );

  return {
    concept: input.concept,
    priority: Math.round(priority),
    reason:
      input.failedChallenges > 0
        ? "recent challenge failure"
        : retentionDue
          ? "retention is due"
          : input.confidenceScore < 60
            ? "confidence dropped"
            : input.weakSeverity >= 45
              ? "weak concept detected"
              : "understanding needs more proof",
    dueAt: retentionDue ? input.nextRevisionAt! : now,
    recommendedAction:
      input.failedChallenges > 0
        ? "retry_after_guided_revision"
        : retentionDue
          ? "retention_challenge"
          : input.understandingScore < 50
            ? "guided_revision"
            : "quick_refresh",
  };
}

export function predictConceptRisk(input: {
  confidenceTrend: number;
  retentionTrend: number;
  challengeFailures: number;
  daysSinceRevision: number;
  understandingScore: number;
}): ConceptRisk {
  const riskScore =
    Math.max(0, -input.confidenceTrend) * 0.35 +
    Math.max(0, -input.retentionTrend) * 0.3 +
    input.challengeFailures * 14 +
    Math.max(0, input.daysSinceRevision - 5) * 3 +
    Math.max(0, 70 - input.understandingScore) * 0.35;

  if (riskScore >= 45) return "High";
  if (riskScore >= 22) return "Medium";
  return "Low";
}
