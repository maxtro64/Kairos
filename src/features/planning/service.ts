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

function startOfWeek(date: Date) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return startOfDay(addDays(date, diff));
}

export async function getPlanner(userId: string) {
  const weekStart = startOfWeek(new Date());
  const weekEnd = addDays(weekStart, 7);
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);

  const [tasks, blocks, milestones, dueFlashcards, challengeReady, goals] =
    await Promise.all([
      prisma.task.findMany({
        where: {
          roadmap: { goal: { userId, archived: false } },
          status: { not: "mastered" },
        },
        orderBy: { updatedAt: "desc" },
        take: 60,
        include: { roadmap: { include: { goal: true } }, subtasks: true },
      }),
      prisma.studyBlock.findMany({
        where: { userId, scheduledDate: { gte: weekStart, lt: weekEnd } },
        orderBy: [{ scheduledDate: "asc" }, { startMinutes: "asc" }],
        include: { task: { include: { roadmap: { include: { goal: true } } } } },
      }),
      prisma.milestone.findMany({
        where: { userId, dueDate: { gte: today, lt: addDays(today, 60) } },
        orderBy: { dueDate: "asc" },
        include: { goal: true },
      }),
      prisma.flashcard.findMany({
        where: { userId, nextReviewAt: { lte: weekEnd } },
        orderBy: { nextReviewAt: "asc" },
        take: 30,
        include: { subtask: true, concept: true },
      }),
      prisma.challenge.findMany({
        where: { userId, status: "generated" },
        orderBy: { createdAt: "asc" },
        take: 20,
        include: { subtask: true },
      }),
      prisma.goal.findMany({
        where: { userId, archived: false },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, deadline: true, dailyStudyTarget: true },
      }),
    ]);

  const todayBlocks = blocks.filter(
    (block) => block.scheduledDate >= today && block.scheduledDate < tomorrow,
  );
  const plannedMinutesToday = todayBlocks.reduce(
    (sum, block) => sum + block.durationMinutes,
    0,
  );
  const urgentTasks = tasks
    .filter((task) => task.progress < 70 || task.status === "needs_revision")
    .slice(0, 5);
  const nearestDeadline =
    milestones[0]?.dueDate ?? goals.find((goal) => goal.deadline)?.deadline;
  const daysLeft = nearestDeadline
    ? Math.max(1, Math.ceil((nearestDeadline.getTime() - Date.now()) / 86400000))
    : null;
  const remainingTaskCount = tasks.filter((task) => task.progress < 100).length;
  const dailyStudyLoad = daysLeft
    ? Math.max(30, Math.ceil((remainingTaskCount * 45) / daysLeft))
    : goals[0]?.dailyStudyTarget
      ? goals[0].dailyStudyTarget * 60
      : 60;

  return {
    weekStart,
    tasks,
    blocks,
    milestones,
    dueFlashcards,
    challengeReady,
    goals,
    todayPlan: {
      plannedMinutesToday,
      suggestedMinutes: dailyStudyLoad,
      urgentTasks,
      dueReviewCount: dueFlashcards.filter((card) => card.nextReviewAt < tomorrow).length,
      challengeCount: challengeReady.length,
    },
  };
}

export async function createStudyBlock(
  userId: string,
  data: {
    taskId?: string | null;
    title: string;
    scheduledDate: Date;
    startMinutes: number;
    durationMinutes: number;
  },
) {
  if (data.taskId) {
    const task = await prisma.task.findFirst({
      where: { id: data.taskId, roadmap: { goal: { userId } } },
      select: { id: true },
    });
    if (!task) throw new Error("Task not found");
  }

  return prisma.studyBlock.create({ data: { ...data, userId } });
}

export async function updateStudyBlock(
  userId: string,
  blockId: string,
  data: {
    taskId?: string | null;
    title?: string;
    scheduledDate?: Date;
    startMinutes?: number;
    durationMinutes?: number;
    status?: "planned" | "completed" | "skipped";
  },
) {
  const block = await prisma.studyBlock.findFirst({
    where: { id: blockId, userId },
    select: { id: true },
  });
  if (!block) throw new Error("Study block not found");
  return prisma.studyBlock.update({ where: { id: blockId }, data });
}

export async function createMilestone(
  userId: string,
  data: {
    goalId?: string | null;
    title: string;
    type: "milestone" | "exam" | "deadline";
    dueDate: Date;
    examMode: boolean;
  },
) {
  if (data.goalId) {
    const goal = await prisma.goal.findFirst({
      where: { id: data.goalId, userId },
      select: { id: true },
    });
    if (!goal) throw new Error("Goal not found");
  }
  return prisma.milestone.create({ data: { ...data, userId } });
}
