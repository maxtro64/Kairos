import { getLearningMode } from "@/features/settings/service";
import { recalculateFromTask } from "@/features/roadmap/service";
import { prisma } from "@/lib/prisma";

async function recalculateOwnedSubtasks(userId: string, subtaskIds: string[]) {
  const uniqueSubtaskIds = [...new Set(subtaskIds.filter(Boolean))];
  for (const subtaskId of uniqueSubtaskIds) {
    const subtask = await prisma.subtask.findFirst({
      where: { id: subtaskId, task: { roadmap: { goal: { userId } } } },
      select: { taskId: true },
    });
    if (subtask) {
      await recalculateFromTask(prisma, subtask.taskId);
    }
  }
}

function minutesFromSeconds(seconds: number) {
  return Math.max(15, Math.ceil(seconds / 60));
}

function estimateMinutes(input: {
  studyTarget?: unknown;
  revisionTarget?: unknown;
  challengeTarget?: unknown;
}) {
  return (
    (input.studyTarget ? 45 : 0) +
    (input.revisionTarget ? 20 : 0) +
    (input.challengeTarget ? 25 : 0)
  );
}

function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function scoreStudyTarget(subtask: {
  progress: number;
  status: string;
  masteryRecords: Array<{
    confidenceScore: number;
    retentionScore: number;
    understandingScore: number;
    updatedAt: Date;
  }>;
}) {
  const mastery = subtask.masteryRecords[0];
  const weakness =
    100 -
    Math.min(
      mastery?.understandingScore ?? subtask.progress,
      mastery?.confidenceScore ?? subtask.progress,
      mastery?.retentionScore ?? subtask.progress,
    );
  const statusBoost = subtask.status === "needs_revision" || subtask.status === "flagged" ? 40 : 0;
  const learningBoost = subtask.status === "learning" ? 18 : 0;
  return weakness + statusBoost + learningBoost + Math.max(0, 100 - subtask.progress) / 4;
}

function missionHrefForSubtask(subtaskId: string, source?: string) {
  const suffix = source ? `&source=${encodeURIComponent(source)}` : "";
  return `/focus?subtaskId=${subtaskId}${suffix}`;
}

export async function getTodayMission(userId: string) {
  const now = new Date();
  const [
    activeGoal,
    revisionDueConcepts,
    verificationDueRecords,
    generatedChallenges,
    weakMasteries,
    completedTodaySessions,
    completedTodayChallenges,
    unreadNotifications,
    learningMode,
    completedTodayRevisions,
  ] = await Promise.all([
    prisma.goal.findFirst({
      where: { userId, archived: false },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        roadmaps: {
          orderBy: { order: "asc" },
          include: {
            tasks: {
              orderBy: { order: "asc" },
              include: {
                subtasks: {
                  orderBy: { order: "asc" },
                  include: {
                    masteryRecords: { where: { userId }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.conceptMastery.findMany({
      where: { userId, nextRevisionAt: { lte: now } },
      orderBy: [{ understandingScore: "asc" }, { nextRevisionAt: "asc" }],
      take: 3,
      include: { concept: true },
    }),
    prisma.masteryRecord.findMany({
      where: { userId, nextVerificationAt: { lte: now } },
      orderBy: [{ understandingScore: "asc" }, { nextVerificationAt: "asc" }],
      take: 3,
      include: { subtask: { include: { task: { include: { roadmap: true } } } } },
    }),
    prisma.challenge.findMany({
      where: { userId, status: "generated" },
      orderBy: { createdAt: "asc" },
      take: 3,
      include: { subtask: true },
    }),
    prisma.masteryRecord.findMany({
      where: {
        userId,
        OR: [
          { understandingScore: { lt: 60 } },
          { confidenceScore: { lt: 60 } },
          { retentionScore: { lt: 55 } },
        ],
      },
      orderBy: [{ understandingScore: "asc" }, { confidenceScore: "asc" }],
      take: 3,
      include: { subtask: { include: { task: { include: { roadmap: true } } } } },
    }),
    prisma.focusSession.findMany({
      where: {
        userId,
        status: "completed",
        startedAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
      select: { durationSeconds: true },
    }),
    prisma.challenge.count({
      where: {
        userId,
        status: "passed",
        submittedAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
    getLearningMode(userId),
    prisma.aIRevisionSession.count({
      where: {
        userId,
        completedAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
    }),
  ]);

  if (!activeGoal) {
    return {
      isEmpty: true,
      activeGoal: null,
      steps: [],
      weakAreas: [],
      revisionDue: [],
      challengeReady: [],
      estimatedMinutes: 0,
      progress: 0,
      completedMinutesToday: completedTodaySessions.reduce(
        (sum, session) => sum + minutesFromSeconds(session.durationSeconds),
        0,
      ),
      completedChallengesToday: completedTodayChallenges,
      unreadNotifications,
      learningMode,
      completedRevisionsToday: completedTodayRevisions,
      completionFeedback: null,
    };
  }

  const flattenedSubtasks = activeGoal.roadmaps.flatMap((roadmap) =>
    roadmap.tasks.flatMap((task) =>
      task.subtasks.map((subtask) => ({
        ...subtask,
        taskTitle: task.title,
        roadmapTitle: roadmap.title,
      })),
    ),
  );
  const studyTargets = flattenedSubtasks
    .filter((subtask) => subtask.status !== "mastered" && subtask.progress < 100)
    .sort((a, b) => scoreStudyTarget(b) - scoreStudyTarget(a))
    .slice(0, 3);
  const studyTarget = studyTargets[0] ?? flattenedSubtasks[0] ?? null;
  const allowAiGuidedRevision = learningMode !== "self_directed";
  const allowChallengePush = learningMode === "ai_mentor";
  const verificationRevisionTargets = verificationDueRecords.map((record) => ({
    id: record.id,
    title: record.subtask.title,
    href: `/revision?subtaskId=${record.subtaskId}&source=mission`,
    score: record.understandingScore,
    reason: "Retention verification is due.",
  }));
  const conceptRevisionTargets = revisionDueConcepts.map((conceptMastery) => ({
    id: conceptMastery.conceptId,
    title: conceptMastery.concept.label,
    href: `/revision?conceptId=${conceptMastery.conceptId}&source=mission`,
    score: conceptMastery.understandingScore,
    reason:
      conceptMastery.nextRevisionAt && conceptMastery.nextRevisionAt < now
        ? "Revision is overdue."
        : "Revision is due today.",
  }));
  const revisionTargets = allowAiGuidedRevision
    ? [...conceptRevisionTargets, ...verificationRevisionTargets]
        .sort((a, b) => a.score - b.score)
        .slice(0, 3)
    : [];
  const revisionTarget = revisionTargets[0] ?? null;
  const generatedChallengeTargets = generatedChallenges.map((challenge) => ({
    id: challenge.id,
    title: challenge.title,
    href: `/challenges?challengeId=${challenge.id}&subtaskId=${challenge.subtaskId}&source=mission`,
    difficulty: challenge.difficulty,
    reason: "A generated challenge is ready to prove understanding.",
  }));
  const verificationChallengeTargets = verificationDueRecords.map((record) => ({
    id: record.id,
    title: `${record.subtask.title} verification`,
    href: `/challenges?subtaskId=${record.subtaskId}&source=mission`,
    difficulty: 4,
    reason: "Delayed verification is ready.",
  }));
  const challengeTargets =
    allowChallengePush || learningMode === "hybrid"
      ? [...generatedChallengeTargets, ...(allowChallengePush ? verificationChallengeTargets : [])]
          .sort((a, b) => b.difficulty - a.difficulty)
          .slice(0, 3)
      : [];
  const challengeTarget = challengeTargets[0] ?? null;
  const weakAreas = weakMasteries.map((record) => ({
    id: record.id,
    title: record.subtask.title,
    score: record.understandingScore,
    href: `/revision?subtaskId=${record.subtaskId}&source=weak_area`,
    reason:
      record.confidenceScore < 60
        ? "confidence low"
        : record.retentionScore < 55
          ? "retention weak"
          : "understanding weak",
  }));

  const steps = [
    studyTarget
      ? {
          id: `study:${studyTarget.id}`,
          type: "study" as const,
          label: "Study",
          title: studyTarget.title,
          href: missionHrefForSubtask(studyTarget.id, "mission"),
          completed: studyTarget.status === "learning" || studyTarget.status === "mastered",
          feedback: studyTarget.status === "mastered" ? "Study completed" : "Ready for focus",
        }
      : null,
    revisionTarget
      ? {
          id: `revision:${revisionTarget.id}`,
          type: "revision" as const,
          label: "Revise",
          title: revisionTarget.title,
          href: revisionTarget.href,
          completed: completedTodayRevisions > 0,
          feedback: completedTodayRevisions > 0 ? "Revision Completed" : revisionTarget.reason,
        }
      : null,
    challengeTarget
      ? {
          id: `challenge:${challengeTarget.id}`,
          type: "challenge" as const,
          label: "Challenge",
          title: challengeTarget.title,
          href: challengeTarget.href,
          completed: completedTodayChallenges > 0,
          feedback: completedTodayChallenges > 0 ? "Challenge Passed" : challengeTarget.reason,
        }
      : null,
  ].filter(isDefined);
  const estimatedMinutes = estimateMinutes({
    studyTarget,
    revisionTarget,
    challengeTarget,
  });
  const completedSteps = steps.filter((step) => step?.completed).length;

  return {
    isEmpty: false,
    activeGoal: {
      id: activeGoal.id,
      title: activeGoal.title,
      subjects: activeGoal.subjects,
      progress: activeGoal.progress,
    },
    activeRoadmap: activeGoal.roadmaps[0]
      ? {
          id: activeGoal.roadmaps[0].id,
          title: activeGoal.roadmaps[0].title,
          progress: activeGoal.roadmaps[0].progress,
        }
      : null,
    steps,
    learningMode,
    studyTargets: studyTargets.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      href: missionHrefForSubtask(subtask.id, "mission"),
      score: Math.round(scoreStudyTarget(subtask)),
      reason:
        subtask.status === "needs_revision" || subtask.status === "flagged"
          ? "Blocked by weak understanding."
          : subtask.progress > 0
            ? "Continue the active learning node."
            : "Next available roadmap node.",
    })),
    weakAreas,
    revisionDue: revisionTargets,
    challengeReady: challengeTargets,
    estimatedMinutes,
    progress: steps.length ? Math.round((completedSteps / steps.length) * 100) : activeGoal.progress,
    completedMinutesToday: completedTodaySessions.reduce(
      (sum, session) => sum + minutesFromSeconds(session.durationSeconds),
      0,
    ),
    completedChallengesToday: completedTodayChallenges,
    completedRevisionsToday: completedTodayRevisions,
    unreadNotifications,
    completionFeedback: null,
  };
}

export async function startTodayMission(userId: string) {
  const mission = await getTodayMission(userId);
  const nextStep = mission.steps.find((step) => !step.completed) ?? mission.steps[0] ?? null;
  return { mission, nextHref: nextStep?.href ?? "/goals" };
}

export async function completeMissionStep(userId: string, stepId: string) {
  const [type, id] = stepId.split(":");
  let completionFeedback:
    | { title: string; body: string; tone: "success" | "warning" | "challenge" }
    | null = null;

  if (type === "study") {
    const subtask = await prisma.subtask.findFirst({
      where: { id, task: { roadmap: { goal: { userId } } } },
      select: { id: true, taskId: true, progress: true },
    });
    if (subtask) {
      await prisma.subtask.update({
        where: { id: subtask.id },
        data: { status: "learning", progress: Math.min(100, subtask.progress + 10) },
      });
      await recalculateFromTask(prisma, subtask.taskId);
    }
    completionFeedback = {
      title: "Study Progress Saved",
      body: "This node moved forward. Keep building evidence through revision or a challenge.",
      tone: "success",
    };
  }

  if (type === "revision") {
    const touchedSubtaskIds = new Set<string>();
    const [conceptResult, directMasteryResult, subtaskMasteryResult] = await Promise.all([
      prisma.conceptMastery.updateMany({
        where: { userId, conceptId: id },
        data: {
          confidenceScore: { increment: 5 },
          understandingScore: { increment: 5 },
          lastEvidenceAt: new Date(),
          nextRevisionAt: new Date(Date.now() + 3 * 86_400_000),
        },
      }),
      prisma.masteryRecord.updateMany({
        where: { id, userId },
        data: {
          confidenceScore: { increment: 5 },
          understandingScore: { increment: 5 },
          evidenceCount: { increment: 1 },
          nextVerificationAt: new Date(Date.now() + 3 * 86_400_000),
        },
      }),
      prisma.masteryRecord.updateMany({
        where: { userId, subtaskId: id },
        data: {
          confidenceScore: { increment: 5 },
          understandingScore: { increment: 5 },
          evidenceCount: { increment: 1 },
          nextVerificationAt: new Date(Date.now() + 3 * 86_400_000),
        },
      }),
    ]);

    const directSubtask = await prisma.subtask.findFirst({
      where: { id, task: { roadmap: { goal: { userId } } } },
      select: { id: true, progress: true },
    });
    if (directSubtask) {
      touchedSubtaskIds.add(directSubtask.id);
    }

    const directMastery = await prisma.masteryRecord.findFirst({
      where: { id, userId },
      select: { subtaskId: true },
    });
    if (directMastery) {
      touchedSubtaskIds.add(directMastery.subtaskId);
    }

    if (conceptResult.count === 0 && directMasteryResult.count === 0 && subtaskMasteryResult.count === 0) {
      if (directSubtask) {
        await prisma.subtask.update({
          where: { id: directSubtask.id },
          data: { status: "learning", progress: Math.min(100, directSubtask.progress + 5) },
        });
      }
    } else if (directSubtask) {
      await prisma.subtask.update({
        where: { id: directSubtask.id },
        data: { status: "learning" },
      });
    }

    const linkedConcepts = await prisma.conceptSubtask.findMany({
      where: {
        OR: [{ subtaskId: id }, { conceptId: id }],
        subtask: { task: { roadmap: { goal: { userId } } } },
      },
      select: { conceptId: true, subtaskId: true },
    });
    linkedConcepts.forEach((concept) => touchedSubtaskIds.add(concept.subtaskId));
    if (linkedConcepts.length > 0) {
      await prisma.conceptMastery.updateMany({
        where: { userId, conceptId: { in: linkedConcepts.map((concept) => concept.conceptId) } },
        data: {
          confidenceScore: { increment: 5 },
          understandingScore: { increment: 5 },
          lastEvidenceAt: new Date(),
          nextRevisionAt: new Date(Date.now() + 3 * 86_400_000),
        },
      });
    }

    await recalculateOwnedSubtasks(userId, [...touchedSubtaskIds]);

    completionFeedback = {
      title: "Revision Completed",
      body: "Kairos pushed the next check forward and added a small confidence signal.",
      tone: "success",
    };
  }

  if (type === "challenge") {
    const challenge = await prisma.challenge.findFirst({
      where: { id, userId },
      select: {
        id: true,
        subtaskId: true,
        status: true,
        passed: true,
        score: true,
        retryAllowedAt: true,
      },
    });
    if (challenge) {
      await recalculateOwnedSubtasks(userId, [challenge.subtaskId]);
    }

    completionFeedback = challenge?.passed || challenge?.status === "passed"
      ? {
          title: "Challenge Passed",
          body: `Score ${challenge.score ?? 0}%. This proof now contributes to mastery.`,
          tone: "success",
        }
      : {
          title: "Challenge Needs Retry",
          body: challenge?.retryAllowedAt
            ? "This challenge is not passed yet. Revise the weak areas before retrying."
            : "Open the challenge, submit an answer, then Kairos can evaluate the result.",
          tone: "warning",
        };
  }

  const mission = await getTodayMission(userId);
  return { ...mission, completionFeedback };
}

export type TodayMission = Awaited<ReturnType<typeof getTodayMission>>;
