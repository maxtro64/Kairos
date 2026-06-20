import { prisma } from "@/lib/prisma";

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export async function getSidebarSummary(userId: string) {
  const today = startOfDay(new Date());
  const [user, topMastery, unreadNotifications, latestNotifications, todayFocus, activeGoal] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
      }),
      prisma.masteryRecord.findFirst({
        where: { userId },
        orderBy: [
          { understandingScore: "desc" },
          { confidenceScore: "desc" },
          { updatedAt: "desc" },
        ],
        select: { belt: true, understandingScore: true },
      }),
      prisma.notification.count({ where: { userId, readAt: null } }),
      prisma.notification.findMany({
        where: { userId, readAt: null },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          actionHref: true,
          createdAt: true,
        },
      }),
      prisma.focusSession.aggregate({
        where: { userId, status: "completed", startedAt: { gte: today } },
        _sum: { durationSeconds: true },
      }),
      prisma.goal.findFirst({
        where: { userId, archived: false },
        orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
        select: {
          title: true,
          progress: true,
          roadmaps: {
            orderBy: { order: "asc" },
            take: 1,
            select: {
              tasks: {
                orderBy: { order: "asc" },
                take: 1,
                select: {
                  subtasks: {
                    orderBy: { order: "asc" },
                    take: 1,
                    select: { id: true, title: true },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

  const focusMinutesToday = Math.round((todayFocus._sum.durationSeconds ?? 0) / 60);
  const firstSubtask = activeGoal?.roadmaps[0]?.tasks[0]?.subtasks[0] ?? null;

  return {
    user: {
      name: user?.name ?? "Kairos Learner",
      image: user?.image ?? null,
    },
    currentBelt: topMastery?.belt ?? "white",
    understandingScore: topMastery?.understandingScore ?? 0,
    streak: focusMinutesToday > 0 ? 1 : 0,
    focusMinutesToday,
    unreadNotifications,
    latestNotifications,
    activeMission: activeGoal
      ? {
          title: firstSubtask?.title ?? activeGoal.title,
          progress: activeGoal.progress,
          href: firstSubtask ? `/focus?subtaskId=${firstSubtask.id}` : "/dashboard",
        }
      : null,
  };
}

export type SidebarSummary = Awaited<ReturnType<typeof getSidebarSummary>>;
