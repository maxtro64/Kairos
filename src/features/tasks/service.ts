import { prisma } from "@/lib/prisma";

export async function listTaskWorkspace(userId: string) {
  const tasks = await prisma.task.findMany({
    where: { roadmap: { goal: { userId, archived: false } } },
    orderBy: [{ roadmap: { updatedAt: "desc" } }, { order: "asc" }],
    take: 80,
    include: {
      roadmap: { include: { goal: true } },
      subtasks: {
        orderBy: { order: "asc" },
        include: {
          notes: { where: { userId }, select: { id: true, title: true } },
          focusSessions: {
            where: { userId },
            orderBy: { startedAt: "desc" },
            take: 5,
            select: {
              id: true,
              status: true,
              durationSeconds: true,
              qualityRating: true,
              confusionFlag: true,
            },
          },
          conceptLinks: {
            include: { concept: { select: { id: true, tag: true, label: true } } },
          },
        },
      },
    },
  });

  return tasks.map((task) => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    progress: task.progress,
    roadmapTitle: task.roadmap.title,
    goalTitle: task.roadmap.goal.title,
    estimatedMinutes: Math.max(25, task.subtasks.length * 25),
    subtasks: task.subtasks.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      description: subtask.description,
      status: subtask.status,
      progress: subtask.progress,
      estimatedMinutes: subtask.focusSessions.length
        ? Math.max(
            15,
            Math.round(
              subtask.focusSessions.reduce(
                (sum, session) => sum + session.durationSeconds,
                0,
              ) /
                subtask.focusSessions.length /
                60,
            ),
          )
        : 25,
      notes: subtask.notes,
      sessions: subtask.focusSessions,
      concepts: subtask.conceptLinks.map((link) => link.concept),
    })),
  }));
}

export type TaskWorkspaceData = Awaited<ReturnType<typeof listTaskWorkspace>>;
