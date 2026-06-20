import { getAchievements } from "@/features/achievements/badge-engine";
import { getTodayMission } from "@/features/mission/service";
import { prisma } from "@/lib/prisma";

function average(values: number[]) {
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export async function getDashboardCommandCenter(userId: string) {
  const today = startOfDay(new Date());
  const [
    user,
    mission,
    weakConcepts,
    conceptHealth,
    completedFocusToday,
    achievements,
    notifications,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, profile: { select: { mainLearningGoal: true } } },
    }),
    getTodayMission(userId),
    prisma.conceptMastery.findMany({
      where: {
        userId,
        OR: [
          { understandingScore: { lt: 70 } },
          { confidenceScore: { lt: 70 } },
          { retentionScore: { lt: 70 } },
          { nextRevisionAt: { lte: new Date() } },
        ],
      },
      orderBy: [
        { understandingScore: "asc" },
        { confidenceScore: "asc" },
        { retentionScore: "asc" },
      ],
      take: 3,
      select: {
        id: true,
        confidenceScore: true,
        retentionScore: true,
        understandingScore: true,
        nextRevisionAt: true,
        concept: { select: { label: true } },
      },
    }),
    prisma.conceptMastery.findMany({
      where: { userId },
      select: {
        confidenceScore: true,
        retentionScore: true,
        understandingScore: true,
      },
      take: 100,
    }),
    prisma.focusSession.aggregate({
      where: { userId, status: "completed", startedAt: { gte: today } },
      _sum: { durationSeconds: true },
      _count: { id: true },
    }),
    getAchievements(userId),
    prisma.notification.findMany({
      where: { userId, readAt: null },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        body: true,
        type: true,
        actionHref: true,
        createdAt: true,
      },
    }),
  ]);

  const unlockedAchievement = achievements.find((badge) => badge.state === "unlocked") ?? null;
  const closestAchievement =
    achievements
      .filter((badge) => badge.state !== "unlocked")
      .sort((a, b) => b.progress - a.progress)[0] ?? null;
  const consistency = Math.min(
    100,
    Math.round(((completedFocusToday._sum.durationSeconds ?? 0) / 3600) * 100),
  );

  return {
    userName: user?.name ?? user?.profile?.mainLearningGoal ?? "Kairos Learner",
    mission,
    weakConcepts: weakConcepts.map((item) => ({
      id: item.id,
      concept: item.concept.label,
      mastery: item.understandingScore,
      confidence: item.confidenceScore,
      retention: item.retentionScore,
      revisionDue: item.nextRevisionAt ? item.nextRevisionAt <= new Date() : false,
    })),
    learningHealth: {
      mastery: average(conceptHealth.map((item) => item.understandingScore)),
      retention: average(conceptHealth.map((item) => item.retentionScore)),
      confidence: average(conceptHealth.map((item) => item.confidenceScore)),
      consistency,
    },
    achievementPreview: {
      recent: unlockedAchievement
        ? {
            title: unlockedAchievement.title,
            progress: unlockedAchievement.progress,
            requirement: unlockedAchievement.requirementText,
          }
        : null,
      closest: closestAchievement
        ? {
            title: closestAchievement.title,
            progress: closestAchievement.progress,
            requirement: closestAchievement.requirementText,
          }
        : null,
    },
    notifications: notifications.map((item) => ({
      id: item.id,
      title: item.title,
      body: item.body,
      type: item.type,
      actionHref: item.actionHref,
    })),
  };
}

export type DashboardCommandCenter = Awaited<ReturnType<typeof getDashboardCommandCenter>>;
