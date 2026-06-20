import { prisma } from "@/lib/prisma";
import { sanitizeAiInput } from "@/features/ai/utils/sanitize-ai-input";

type RevisionSignal = {
  type:
    | "failed_challenge"
    | "confidence_drop"
    | "confusion_flag"
    | "weak_mastery"
    | "retention_due"
    | "weak_concept"
    | "low_understanding"
    | "recent_note"
    | "recent_session";
  label: string;
  priority: number;
  reason: string;
};

export function rankRevisionSignals(signals: RevisionSignal[]) {
  const typeWeight: Record<RevisionSignal["type"], number> = {
    failed_challenge: 100,
    confidence_drop: 94,
    confusion_flag: 88,
    weak_mastery: 84,
    retention_due: 80,
    weak_concept: 76,
    low_understanding: 72,
    recent_note: 38,
    recent_session: 24,
  };

  return [...signals]
    .map((signal) => ({
      ...signal,
      priority: Math.max(signal.priority, typeWeight[signal.type]),
    }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 12);
}

function challengeRecommendationFromScores(input: {
  confidenceScore: number | null;
  understandingScore: number | null;
  retentionDue: boolean;
}) {
  if (input.retentionDue) return "Retention Challenge";
  if ((input.confidenceScore ?? 0) < 55) return "Easy Challenge";
  if ((input.understandingScore ?? 0) < 70) return "Medium Challenge";
  return "Application Challenge";
}

function contextLabelFromMastery(subtaskTitle: string, belt: string) {
  return `${subtaskTitle} mastery (${belt} belt)`;
}

export async function buildRevisionContext(userId: string, subtaskId: string) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: subtaskId, task: { roadmap: { goal: { userId } } } },
    include: {
      task: {
        include: {
          roadmap: {
            include: {
              goal: true,
            },
          },
        },
      },
      notes: {
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          title: true,
          contentText: true,
          template: true,
          updatedAt: true,
        },
      },
      focusSessions: {
        orderBy: { startedAt: "desc" },
        take: 8,
        select: {
          durationSeconds: true,
          quickNote: true,
          qualityRating: true,
          confusionFlag: true,
          startedAt: true,
        },
      },
      doubts: {
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 8,
        select: {
          title: true,
          description: true,
          status: true,
          conceptTags: true,
          updatedAt: true,
        },
      },
      revisionSessions: {
        orderBy: { updatedAt: "desc" },
        take: 4,
        select: {
          summary: true,
          conceptTags: true,
          analogiesUsed: true,
          mode: true,
          updatedAt: true,
        },
      },
      challenges: {
        orderBy: { updatedAt: "desc" },
        take: 8,
        select: {
          type: true,
          status: true,
          score: true,
          confidenceScore: true,
          passed: true,
          feedback: true,
          failedAreas: true,
          weakConcepts: true,
          evidenceGenerated: true,
          revisionSuggestion: true,
          submittedAt: true,
          updatedAt: true,
        },
      },
      masteryRecords: {
        where: { userId },
        take: 1,
        select: {
          belt: true,
          confidenceScore: true,
          retentionScore: true,
          understandingScore: true,
          evidenceCount: true,
          lastChallengeAt: true,
          lastRetentionCheckAt: true,
          nextVerificationAt: true,
          masteryLockedUntil: true,
          updatedAt: true,
        },
      },
      conceptLinks: {
        include: {
          concept: {
            include: {
              masteries: {
                where: { userId },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!subtask) {
    throw new Error("Subtask not found");
  }

  const confusionFlags = subtask.focusSessions.filter((session) => session.confusionFlag);
  const qualityRatings = subtask.focusSessions
    .map((session) => session.qualityRating)
    .filter((rating): rating is number => typeof rating === "number");
  const averageQuality =
    qualityRatings.length > 0
      ? Math.round(
          (qualityRatings.reduce((sum, rating) => sum + rating, 0) /
            qualityRatings.length) *
            10,
        ) / 10
      : null;
  const failedChallenges = subtask.challenges.filter(
    (challenge) => challenge.status === "failed" || challenge.passed === false,
  );
  const mastery = subtask.masteryRecords.length > 0 ? subtask.masteryRecords[0] : null;
  const confusionNotes = confusionFlags
    .map((session) => session.quickNote)
    .filter((note): note is string => Boolean(note));
  const weakAreas = [
    ...new Set([
      ...confusionNotes,
      ...subtask.doubts.flatMap((doubt) => [
        doubt.title,
        doubt.description,
        ...doubt.conceptTags,
      ]),
      ...failedChallenges.flatMap((challenge) => challenge.failedAreas),
      ...subtask.challenges.flatMap((challenge) => challenge.weakConcepts),
    ]),
  ].slice(0, 10);
  const evidenceGaps = failedChallenges
    .flatMap((challenge) => challenge.revisionSuggestion ?? [])
    .filter(Boolean)
    .slice(0, 5);
  const now = new Date();
  const lowConfidenceConcepts = subtask.conceptLinks
    .map((link) => ({
      tag: link.concept.tag,
      label: link.concept.label,
      confidenceScore: link.concept.masteries[0]?.confidenceScore ?? null,
      understandingScore: link.concept.masteries[0]?.understandingScore ?? null,
      retentionScore: link.concept.masteries[0]?.retentionScore ?? null,
      nextRevisionAt: link.concept.masteries[0]?.nextRevisionAt ?? null,
      retentionDue:
        Boolean(link.concept.masteries[0]?.nextRevisionAt) &&
        link.concept.masteries[0]!.nextRevisionAt!.getTime() <= now.getTime(),
    }))
    .filter(
      (concept) =>
        concept.confidenceScore === null ||
        concept.confidenceScore < 65 ||
        concept.understandingScore === null ||
        concept.understandingScore < 65 ||
        concept.retentionDue,
    )
    .sort((a, b) => (a.confidenceScore ?? 0) - (b.confidenceScore ?? 0))
    .slice(0, 8);
  const prioritySignals = rankRevisionSignals([
    ...failedChallenges.flatMap((challenge) =>
      (challenge.failedAreas.length ? challenge.failedAreas : [challenge.revisionSuggestion])
        .filter(Boolean)
        .map((area) => ({
          type: "failed_challenge" as const,
          label: area!,
          priority: 100 - Math.min(20, challenge.score ?? 0),
          reason: `Failed ${challenge.type} challenge`,
        })),
    ),
    ...lowConfidenceConcepts.map((concept) => ({
      type: concept.retentionDue
        ? ("retention_due" as const)
        : concept.confidenceScore !== null && concept.confidenceScore < 60
          ? ("confidence_drop" as const)
          : ("low_understanding" as const),
      label: concept.label,
      priority: concept.retentionDue ? 90 : 100 - (concept.confidenceScore ?? 45),
      reason: `Confidence ${concept.confidenceScore ?? "unknown"}, understanding ${
        concept.understandingScore ?? "unknown"
      }`,
    })),
    ...confusionNotes.map((note) => ({
      type: "confusion_flag" as const,
      label: note,
      priority: 88,
      reason: "Confusion flag from focus session",
    })),
    ...(mastery &&
    (mastery.confidenceScore < 65 ||
      mastery.retentionScore < 65 ||
      mastery.understandingScore < 65 ||
      mastery.evidenceCount < 2)
      ? [
          {
            type: "weak_mastery" as const,
            label: contextLabelFromMastery(subtask.title, mastery.belt),
            priority:
              96 -
              Math.min(
                mastery.confidenceScore,
                mastery.retentionScore,
                mastery.understandingScore,
              ),
            reason: `Mastery is ${mastery.belt}; confidence ${mastery.confidenceScore}, retention ${mastery.retentionScore}, understanding ${mastery.understandingScore}`,
          },
        ]
      : []),
    ...weakAreas.map((area) => ({
      type: "weak_concept" as const,
      label: area ?? "Unknown Concept",
      priority: 82,
      reason: "Repeated weak-area signal",
    })),
  ]);
  const rankedNotes = subtask.notes
    .map((note) => {
      const text = note.contentText.toLowerCase();
      const weakMatches = weakAreas.filter((area) =>
        area ? text.includes(area.toLowerCase()) : false,
      ).length;
      return { note, rank: weakMatches * 3 + (note.template === "revision_note" ? 2 : 0) };
    })
    .sort((a, b) => b.rank - a.rank);

  return {
    hierarchy: {
      goal: subtask.task.roadmap.goal.title,
      roadmap: subtask.task.roadmap.title,
      task: subtask.task.title,
      subtask: subtask.title,
    },
    understandingLevel: {
      status: subtask.status,
      progress: subtask.progress,
      mastery,
    },
    weakAreaPriority: {
      weakAreas,
      evidenceGaps,
      lowConfidenceConcepts,
      prioritySignals,
      recommendedChallenge: challengeRecommendationFromScores({
        confidenceScore: lowConfidenceConcepts[0]?.confidenceScore ?? null,
        understandingScore: lowConfidenceConcepts[0]?.understandingScore ?? null,
        retentionDue: lowConfidenceConcepts.some((concept) => concept.retentionDue),
      }),
      recentFailures: failedChallenges.map((challenge) => ({
        type: challenge.type,
        score: challenge.score,
        confidenceScore: challenge.confidenceScore,
        failedAreas: challenge.failedAreas,
        revisionSuggestion: challenge.revisionSuggestion,
        submittedAt: challenge.submittedAt,
      })),
    },
    notes: rankedNotes.map(({ note, rank }) => ({
      title: note.title,
      template: note.template,
      updatedAt: note.updatedAt,
      relevanceRank: rank,
      excerpt: sanitizeAiInput(note.contentText, rank > 0 ? 4500 : 2500),
    })),
    sessionHistory: {
      totalSessions: subtask.focusSessions.length,
      averageQuality,
      confusionCount: confusionFlags.length,
      recent: subtask.focusSessions.map((session) => ({
        durationSeconds: session.durationSeconds,
        quickNote: session.quickNote ? sanitizeAiInput(session.quickNote, 600) : session.quickNote,
        qualityRating: session.qualityRating,
        confusionFlag: session.confusionFlag,
        startedAt: session.startedAt,
      })),
    },
    doubts: subtask.doubts.map((doubt) => ({
      title: sanitizeAiInput(doubt.title, 240),
      description: sanitizeAiInput(doubt.description, 900),
      status: doubt.status,
      conceptTags: doubt.conceptTags,
      updatedAt: doubt.updatedAt,
    })),
    previousMemory: {
      summaries: subtask.revisionSessions
        .map((session) => session.summary)
        .filter(Boolean),
      conceptTags: [...new Set(subtask.revisionSessions.flatMap((s) => s.conceptTags))],
      previousAnalogies: [
        ...new Set(subtask.revisionSessions.flatMap((s) => s.analogiesUsed)),
      ],
    },
    challengeHistory: subtask.challenges.map((challenge) => ({
      type: challenge.type,
      status: challenge.status,
      score: challenge.score,
      confidenceScore: challenge.confidenceScore,
      feedback: challenge.feedback,
      failedAreas: challenge.failedAreas,
      weakConcepts: challenge.weakConcepts,
      evidenceGenerated: challenge.evidenceGenerated,
      revisionSuggestion: challenge.revisionSuggestion,
      updatedAt: challenge.updatedAt,
    })),
  };
}

export type RevisionContext = Awaited<ReturnType<typeof buildRevisionContext>>;
