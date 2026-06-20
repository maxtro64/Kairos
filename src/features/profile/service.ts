import { getAchievements } from "@/features/achievements/badge-engine";
import { prisma } from "@/lib/prisma";

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function dateKey(date: Date) {
  return startOfDay(date).toISOString().slice(0, 10);
}

function calculateCurrentStreak(dates: Date[]) {
  const activeDays = new Set(dates.map(dateKey));
  let cursor = startOfDay(new Date());
  let streak = 0;

  while (activeDays.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function heatLevel(minutes: number, challenges: number, revisions: number) {
  const score = minutes + challenges * 30 + revisions * 20;
  if (score >= 120) return 4;
  if (score >= 75) return 3;
  if (score >= 30) return 2;
  if (score > 0) return 1;
  return 0;
}

export async function getProfileSummary(userId: string) {
  const heatmapStart = addDays(startOfDay(new Date()), -104);

  const [
    user,
    focusSessions,
    challengeAttempts,
    revisionSessions,
    masteryRecords,
    conceptMasteries,
    badges,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        profile: {
          select: {
            mainLearningGoal: true,
            currentLevel: true,
            subjects: true,
          },
        },
      },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed", startedAt: { gte: heatmapStart } },
      orderBy: { startedAt: "desc" },
      include: { subtask: { include: { task: { include: { roadmap: { include: { goal: true } } } } } } },
      take: 500,
    }),
    prisma.challengeAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 500,
      include: { challenge: { include: { subtask: true } } },
    }),
    prisma.aIRevisionSession.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 300,
      include: { subtask: true },
    }),
    prisma.masteryRecord.findMany({
      where: { userId },
      orderBy: [{ understandingScore: "desc" }, { updatedAt: "desc" }],
      take: 100,
      include: { subtask: { include: { task: { include: { roadmap: true } } } } },
    }),
    prisma.conceptMastery.findMany({
      where: { userId },
      orderBy: [{ understandingScore: "desc" }, { updatedAt: "desc" }],
      take: 100,
      include: { concept: true },
    }),
    getAchievements(userId),
  ]);

  const focusMinutes = Math.round(
    focusSessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60,
  );
  const solvedChallenges = challengeAttempts.filter((attempt) => attempt.passed).length;
  const totalChallenges = challengeAttempts.length;
  const accuracy = totalChallenges ? Math.round((solvedChallenges / totalChallenges) * 100) : 0;
  const conceptsMastered =
    conceptMasteries.filter((concept) => concept.understandingScore >= 80).length +
    masteryRecords.filter((record) => record.understandingScore >= 80 || record.belt !== "white").length;
  const completedRevisions = revisionSessions.filter((session) => session.completedAt).length;
  const xp =
    focusMinutes * 4 +
    solvedChallenges * 120 +
    completedRevisions * 45 +
    conceptsMastered * 160 +
    badges.filter((badge) => badge.state === "unlocked").length * 250;
  const rank = Math.max(1, Math.round(100000 / Math.max(1, Math.log10(xp + 10))));
  const streak = calculateCurrentStreak(focusSessions.map((session) => session.startedAt));

  const activityByDay = new Map<
    string,
    { minutes: number; challenges: number; revisions: number; events: number }
  >();
  for (let index = 0; index < 105; index += 1) {
    const day = addDays(heatmapStart, index);
    activityByDay.set(dateKey(day), { minutes: 0, challenges: 0, revisions: 0, events: 0 });
  }
  for (const session of focusSessions) {
    const key = dateKey(session.startedAt);
    const current = activityByDay.get(key);
    if (!current) continue;
    current.minutes += Math.round(session.durationSeconds / 60);
    current.events += 1;
  }
  for (const attempt of challengeAttempts) {
    const key = dateKey(attempt.createdAt);
    const current = activityByDay.get(key);
    if (!current) continue;
    current.challenges += 1;
    current.events += 1;
  }
  for (const revision of revisionSessions) {
    const key = dateKey(revision.updatedAt);
    const current = activityByDay.get(key);
    if (!current) continue;
    current.revisions += revision.completedAt ? 1 : 0;
    current.events += 1;
  }

  const heatmap = [...activityByDay.entries()].map(([date, value]) => ({
    date,
    ...value,
    level: heatLevel(value.minutes, value.challenges, value.revisions),
  }));

  const recentActivity = [
    ...focusSessions.slice(0, 10).map((session) => ({
      id: `focus:${session.id}`,
      type: "focus" as const,
      title: `Focused on ${session.subtask.title}`,
      description: `${Math.round(session.durationSeconds / 60)} min / ${session.subtask.task.roadmap.goal.title}`,
      href: `/focus?subtaskId=${session.subtaskId}`,
      createdAt: session.startedAt,
    })),
    ...challengeAttempts.slice(0, 10).map((attempt) => ({
      id: `challenge:${attempt.id}`,
      type: "challenge" as const,
      title: attempt.passed ? "Challenge passed" : "Challenge attempted",
      description: `${attempt.challenge.title} / ${attempt.score}%`,
      href: "/challenges",
      createdAt: attempt.createdAt,
    })),
    ...revisionSessions.slice(0, 10).map((session) => ({
      id: `revision:${session.id}`,
      type: "revision" as const,
      title: session.completedAt ? "Revision completed" : "Revision started",
      description: session.subtask.title,
      href: "/revision",
      createdAt: session.updatedAt,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 12);

  const conceptMastery = [
    ...conceptMasteries.map((concept) => ({
      id: concept.id,
      title: concept.concept.label,
      type: "concept" as const,
      understandingScore: concept.understandingScore,
      confidenceScore: concept.confidenceScore,
      retentionScore: concept.retentionScore,
      belt: null,
      updatedAt: concept.updatedAt,
    })),
    ...masteryRecords.map((record) => ({
      id: record.id,
      title: record.subtask.title,
      type: "subtask" as const,
      understandingScore: record.understandingScore,
      confidenceScore: record.confidenceScore,
      retentionScore: record.retentionScore,
      belt: record.belt,
      updatedAt: record.updatedAt,
    })),
  ]
    .sort((a, b) => b.understandingScore - a.understandingScore)
    .slice(0, 16);

  return {
    user: {
      id: user?.id ?? userId,
      name: user?.name ?? "Kairos Learner",
      email: user?.email ?? null,
      image: user?.image ?? null,
      joinedAt: user?.createdAt ?? new Date(),
      mainLearningGoal: user?.profile?.mainLearningGoal ?? null,
      currentLevel: user?.profile?.currentLevel ?? null,
      subjects: user?.profile?.subjects ?? [],
    },
    stats: {
      rank,
      xp,
      focusMinutes,
      challengesSolved: solvedChallenges,
      challengeAttempts: totalChallenges,
      conceptsMastered,
      accuracy,
      streak,
      badgesUnlocked: badges.filter((badge) => badge.state === "unlocked").length,
      revisionsCompleted: completedRevisions,
    },
    heatmap,
    recentActivity,
    badges: badges.slice(0, 12),
    conceptMastery,
    isEmpty: focusSessions.length === 0 && challengeAttempts.length === 0 && conceptMasteries.length === 0,
  };
}

export type ProfileSummary = Awaited<ReturnType<typeof getProfileSummary>>;
