import { beltOrder } from "@/features/challenges/types";
import {
  calculateUnderstandingScore,
  conceptHealth,
  detectWeakConcepts,
  generateRevisionNeed,
  predictConceptRisk,
} from "@/features/mastery/understanding-model";
import { prisma } from "@/lib/prisma";

function hours(seconds: number) {
  return Math.round((seconds / 3600) * 10) / 10;
}

function average(values: number[]) {
  if (values.length === 0) return null;
  return (
    Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
  );
}

export async function recordUnderstandingRating(
  userId: string,
  data: { subtaskId: string; before: number; after: number },
) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: data.subtaskId, task: { roadmap: { goal: { userId } } } },
    select: { id: true },
  });

  if (!subtask) throw new Error("Subtask not found");

  return prisma.understandingSnapshot.create({
    data: {
      userId,
      subtaskId: data.subtaskId,
      before: data.before,
      after: data.after,
      delta: data.after - data.before,
      source: "self_rating",
    },
  });
}

export async function getAnalyticsDashboard(userId: string) {
  const [
    subtasks,
    snapshots,
    sessions,
    masteryRecords,
    challengeAttempts,
    conceptMasteries,
    revisionSessions,
    masteryEvidence,
  ] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { updatedAt: "desc" },
      take: 80,
      include: {
        task: { include: { roadmap: { include: { goal: true } } } },
      },
    }),
    prisma.understandingSnapshot.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { subtask: { select: { title: true } } },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed" },
      orderBy: { startedAt: "asc" },
      include: { subtask: { select: { id: true, title: true } } },
    }),
    prisma.masteryRecord.findMany({ where: { userId } }),
    prisma.challengeAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { challenge: { select: { subtaskId: true, difficulty: true, type: true } } },
    }),
    prisma.conceptMastery.findMany({
      where: { userId },
      include: { concept: true },
      orderBy: { understandingScore: "asc" },
      take: 80,
    }),
    prisma.aIRevisionSession.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: { subtaskId: true, completedAt: true, updatedAt: true },
    }),
    prisma.masteryEvidence.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 400,
      select: { subtaskId: true, type: true, createdAt: true },
    }),
  ]);

  const sessionBySubtask = new Map<string, typeof sessions>();
  for (const session of sessions) {
    sessionBySubtask.set(session.subtaskId, [
      ...(sessionBySubtask.get(session.subtaskId) ?? []),
      session,
    ]);
  }

  const latestSnapshotBySubtask = new Map<string, (typeof snapshots)[number]>();
  for (const snapshot of snapshots) {
    latestSnapshotBySubtask.set(snapshot.subtaskId, snapshot);
  }

  const attemptsBySubtask = new Map<string, typeof challengeAttempts>();
  for (const attempt of challengeAttempts) {
    attemptsBySubtask.set(attempt.challenge.subtaskId, [
      ...(attemptsBySubtask.get(attempt.challenge.subtaskId) ?? []),
      attempt,
    ]);
  }

  const revisionsBySubtask = new Map<string, typeof revisionSessions>();
  for (const revision of revisionSessions) {
    revisionsBySubtask.set(revision.subtaskId, [
      ...(revisionsBySubtask.get(revision.subtaskId) ?? []),
      revision,
    ]);
  }

  const evidenceBySubtask = new Map<string, typeof masteryEvidence>();
  for (const evidence of masteryEvidence) {
    if (!evidence.subtaskId) continue;
    evidenceBySubtask.set(evidence.subtaskId, [
      ...(evidenceBySubtask.get(evidence.subtaskId) ?? []),
      evidence,
    ]);
  }

  const masteryBySubtask = new Map(masteryRecords.map((record) => [record.subtaskId, record]));

  const concepts = subtasks.map((subtask) => {
    const conceptSessions = sessionBySubtask.get(subtask.id) ?? [];
    const investedSeconds = conceptSessions.reduce(
      (sum, session) => sum + session.durationSeconds,
      0,
    );
    const quality = average(
      conceptSessions
        .map((session) => session.qualityRating)
        .filter((rating): rating is number => typeof rating === "number"),
    );
    const latestSnapshot = latestSnapshotBySubtask.get(subtask.id);
    const mastery = masteryBySubtask.get(subtask.id);
    const belt = mastery?.belt ?? "white";
    const attempts = attemptsBySubtask.get(subtask.id) ?? [];
    const revisions = revisionsBySubtask.get(subtask.id) ?? [];
    const evidence = evidenceBySubtask.get(subtask.id) ?? [];
    const failedAttempts = attempts.filter((attempt) => !attempt.passed).length;
    const passedAttempts = attempts.filter((attempt) => attempt.passed).length;
    const completedRevisions = revisions.filter((revision) => revision.completedAt).length;
    const challengeFailureRate =
      attempts.length > 0 ? Math.round((failedAttempts / attempts.length) * 100) : 0;
    const challengeSuccessRate =
      attempts.length > 0 ? Math.round((passedAttempts / attempts.length) * 100) : 0;
    const averageChallengeScore = average(attempts.map((attempt) => attempt.score)) ?? 0;
    const averageChallengeDifficulty =
      average(attempts.map((attempt) => attempt.challenge.difficulty)) ?? 0;
    const revisionCompletionRate =
      revisions.length > 0 ? Math.round((completedRevisions / revisions.length) * 100) : 0;
    const weakAreaRecurrence = attempts.reduce(
      (sum, attempt) => sum + attempt.weakConcepts.length,
      0,
    );
    const latestEvidenceAt = evidence[0]?.createdAt ?? mastery?.updatedAt ?? latestSnapshot?.createdAt ?? null;
    const daysSinceLastEvidence = latestEvidenceAt
      ? Math.floor((Date.now() - latestEvidenceAt.getTime()) / 86_400_000)
      : null;
    const retentionOverdue = Boolean(
      mastery?.nextVerificationAt && mastery.nextVerificationAt.getTime() <= Date.now(),
    );
    const calculatedUnderstanding = calculateUnderstandingScore({
      confidenceScore: mastery?.confidenceScore ?? (latestSnapshot ? latestSnapshot.after * 10 : 0),
      retentionScore: mastery?.retentionScore ?? 0,
      challengeSuccessRate,
      averageChallengeScore,
      averageChallengeDifficulty,
      evidenceDiversityCount: new Set(evidence.map((item) => item.type)).size,
      revisionSuccessRate: revisionCompletionRate,
      sessionQualityAverage: quality ?? 0,
      weakAreaRecurrence,
      challengeFailureRate,
      conceptAgeDays: Math.max(0, Math.floor((Date.now() - subtask.createdAt.getTime()) / 86_400_000)),
      daysSinceLastEvidence,
      retentionOverdue,
    });
    const understandingScore = mastery?.understandingScore
      ? Math.round((mastery.understandingScore * 0.6) + (calculatedUnderstanding * 0.4))
      : calculatedUnderstanding;
    const health = conceptHealth(understandingScore);
    const risk = predictConceptRisk({
      confidenceTrend: latestSnapshot?.delta ? latestSnapshot.delta * 5 : 0,
      retentionTrend: retentionOverdue ? -12 : 0,
      challengeFailures: failedAttempts,
      daysSinceRevision: mastery?.lastChallengeAt
        ? Math.floor((Date.now() - mastery.lastChallengeAt.getTime()) / 86_400_000)
        : 99,
      understandingScore,
    });
    const effortVsProgress =
      investedSeconds > 0
        ? Math.round((subtask.progress / hours(investedSeconds)) * 10) / 10
        : null;

    return {
      id: subtask.id,
      title: subtask.title,
      hierarchy: `${subtask.task.roadmap.goal.title} / ${subtask.task.title}`,
      status: subtask.status,
      progress: subtask.progress,
      understandingScore,
      health,
      risk,
      confidenceScore: mastery?.confidenceScore ?? 0,
      retentionScore: mastery?.retentionScore ?? 0,
      challengeSuccessRate,
      revisionCompletionRate,
      challengeFailureRate,
      weakAreaRecurrence,
      belt,
      hoursInvested: hours(investedSeconds),
      quality,
      latestBefore: latestSnapshot?.before ?? null,
      latestAfter: latestSnapshot?.after ?? null,
      latestDelta: latestSnapshot?.delta ?? null,
      effortVsProgress,
      revisionDue:
        subtask.status === "needs_revision" ||
        subtask.status === "flagged" ||
        (mastery?.nextVerificationAt ? mastery.nextVerificationAt.getTime() <= Date.now() : false) ||
        (conceptSessions[0]?.endedAt
          ? Date.now() - conceptSessions[conceptSessions.length - 1].endedAt!.getTime() >
            3 * 24 * 60 * 60 * 1000
          : false),
    };
  });

  const weakConceptSignals = [
    ...concepts.map((concept) => ({
      concept: concept.title,
      failedChallenges: Math.round((concept.challengeFailureRate / 100) * 3),
      confusionFlags: conceptSessionsConfusionCount(sessionBySubtask.get(concept.id) ?? []),
      confidenceScore: concept.confidenceScore,
      retentionScore: concept.retentionScore,
      repeatedRevisionNeed: concept.revisionDue ? 1 : 0,
    })),
    ...conceptMasteries.map((item) => ({
      concept: item.concept.label,
      failedChallenges: item.challengeSuccessRate < 60 ? 1 : 0,
      confidenceScore: item.confidenceScore,
      retentionScore: item.retentionScore,
      repeatedRevisionNeed: item.nextRevisionAt && item.nextRevisionAt.getTime() <= Date.now() ? 1 : 0,
    })),
  ];
  const weakConceptDetector = detectWeakConcepts(weakConceptSignals).slice(0, 8);
  const revisionNeeds = concepts
    .filter((concept) => concept.revisionDue || concept.understandingScore < 70 || concept.challengeFailureRate > 0)
    .map((concept) =>
      generateRevisionNeed({
        concept: concept.title,
        confidenceScore: concept.confidenceScore,
        retentionScore: concept.retentionScore,
        understandingScore: concept.understandingScore,
        failedChallenges: Math.round((concept.challengeFailureRate / 100) * 3),
        weakSeverity:
          weakConceptDetector.find((weak) => weak.concept === concept.title)?.severity ?? 0,
        nextRevisionAt:
          masteryBySubtask.get(concept.id)?.nextVerificationAt ?? null,
      }),
    )
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 8);

  const beltDistribution = beltOrder.map((belt) => ({
    belt,
    count: concepts.filter((concept) => concept.belt === belt).length,
  }));
  const totalFocusSeconds = sessions.reduce((sum, session) => sum + session.durationSeconds, 0);
  const totalChallengeAttempts = challengeAttempts.length;
  const successfulChallenges = challengeAttempts.filter((attempt) => attempt.passed).length;
  const completedRevisionSessions = revisionSessions.filter((session) => session.completedAt).length;
  const averageUnderstanding = concepts.length
    ? Math.round(concepts.reduce((sum, concept) => sum + concept.understandingScore, 0) / concepts.length)
    : 0;
  const averageConfidence = concepts.length
    ? Math.round(concepts.reduce((sum, concept) => sum + concept.confidenceScore, 0) / concepts.length)
    : 0;
  const averageRetention = concepts.length
    ? Math.round(concepts.reduce((sum, concept) => sum + concept.retentionScore, 0) / concepts.length)
    : 0;
  const focusDays = new Set(sessions.map((session) => session.startedAt.toISOString().slice(0, 10))).size;
  const focusConsistency = sessions.length
    ? Math.min(100, Math.round((focusDays / 7) * 100))
    : 0;
  const challengeSuccess = totalChallengeAttempts
    ? Math.round((successfulChallenges / totalChallengeAttempts) * 100)
    : 0;
  const revisionCompletion = revisionSessions.length
    ? Math.round((completedRevisionSessions / revisionSessions.length) * 100)
    : 0;

  return {
    summary: {
      understandingScore: averageUnderstanding,
      confidenceScore: averageConfidence,
      retentionScore: averageRetention,
      conceptHealth: {
        green: concepts.filter((concept) => concept.health === "green").length,
        yellow: concepts.filter((concept) => concept.health === "yellow").length,
        orange: concepts.filter((concept) => concept.health === "orange").length,
        red: concepts.filter((concept) => concept.health === "red").length,
      },
      focusTimeHours: hours(totalFocusSeconds),
      focusConsistency,
      challengeSuccess,
      revisionCompletion,
      masteryProgress: concepts.length
        ? Math.round(
            (concepts.reduce((sum, concept) => sum + beltOrder.indexOf(concept.belt), 0) /
              (concepts.length * Math.max(1, beltOrder.length - 1))) *
              100,
          )
        : 0,
    },
    concepts,
    understandingGrowth: snapshots.map((snapshot) => ({
      label: snapshot.subtask.title,
      before: snapshot.before,
      after: snapshot.after,
      delta: snapshot.delta,
      createdAt: snapshot.createdAt,
    })),
    studyHours: concepts
      .filter((concept) => concept.hoursInvested > 0)
      .sort((a, b) => b.hoursInvested - a.hoursInvested)
      .slice(0, 8),
    qualityTrend: sessions
      .filter((session) => typeof session.qualityRating === "number")
      .map((session) => ({
        label: session.subtask.title,
        quality: session.qualityRating!,
        startedAt: session.startedAt,
      })),
    beltDistribution,
    weakConcepts: concepts
      .filter((concept) => concept.understandingScore < 60 || concept.status === "needs_revision")
      .slice(0, 8),
    flaggedConcepts: concepts
      .filter(
        (concept) => concept.status === "flagged" || concept.status === "needs_revision",
      )
      .slice(0, 8),
    revisionDueItems: concepts.filter((concept) => concept.revisionDue).slice(0, 8),
    weakConceptDetector,
    revisionNeeds,
    knowledgeRadar: {
      strong: concepts.filter((concept) => concept.understandingScore >= 80).slice(0, 8),
      weak: concepts.filter((concept) => concept.understandingScore < 60).slice(0, 8),
      decaying: concepts.filter((concept) => concept.risk === "High").slice(0, 8),
      growing: concepts
        .filter((concept) => (concept.latestDelta ?? 0) > 0)
        .sort((a, b) => (b.latestDelta ?? 0) - (a.latestDelta ?? 0))
        .slice(0, 8),
    },
  };
}

function conceptSessionsConfusionCount(sessions: Array<{ confusionFlag: boolean }>) {
  return sessions.filter((session) => session.confusionFlag).length;
}
