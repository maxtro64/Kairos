import { generateWeeklyJournalInsight } from "@/features/journal/ai";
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

function labelHour(hour: number) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const normalized = hour % 12 || 12;
  return `${normalized} ${suffix}`;
}

function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

type WeeklyContext = Awaited<ReturnType<typeof buildWeeklyContext>>;

export async function getJournalDashboard(userId: string) {
  const today = startOfDay(new Date());
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 7);
  const [dailyEntries, todayEntry, weeklyEntry, context] = await Promise.all([
    prisma.journalEntry.findMany({
      where: { userId, type: "daily", entryDate: { gte: weekStart, lt: weekEnd } },
      orderBy: { entryDate: "desc" },
    }),
    prisma.journalEntry.findUnique({
      where: { userId_type_entryDate: { userId, type: "daily", entryDate: today } },
    }),
    prisma.journalEntry.findUnique({
      where: { userId_type_entryDate: { userId, type: "weekly", entryDate: weekStart } },
    }),
    buildWeeklyContext(userId, weekStart),
  ]);

  return {
    today,
    weekStart,
    weekEnd,
    dailyEntries,
    todayEntry,
    weeklyEntry,
    studiedTasks: context.studiedTasks,
    linkedToday: context.linkedToday,
    weeklyWins: weeklyEntry?.weeklyWins.length
      ? weeklyEntry.weeklyWins
      : context.weeklyWins,
    reflectionSignals: {
      avoidedSubjects: context.avoidedSubjects,
      bestFocusHours: context.bestFocusHours,
      lowQualitySessions: context.lowQualitySessions,
      strongestImprovementArea: context.strongestImprovementArea,
      repeatedlyFlaggedConcept: context.repeatedlyFlaggedConcept,
    },
  };
}

export async function upsertDailyJournal(
  userId: string,
  data: {
    entryDate: Date;
    moodBefore?: number | null;
    moodAfter?: number | null;
    problem?: string | null;
    solution?: string | null;
    reflection?: string | null;
  },
) {
  const entryDate = startOfDay(data.entryDate);
  const links = await getStudyLinksForDay(userId, entryDate);

  return prisma.journalEntry.upsert({
    where: { userId_type_entryDate: { userId, type: "daily", entryDate } },
    create: {
      userId,
      type: "daily",
      entryDate,
      moodBefore: data.moodBefore,
      moodAfter: data.moodAfter,
      problem: data.problem,
      solution: data.solution,
      reflection: data.reflection,
      linkedTaskIds: links.taskIds,
      linkedSubtaskIds: links.subtaskIds,
    },
    update: {
      moodBefore: data.moodBefore,
      moodAfter: data.moodAfter,
      problem: data.problem,
      solution: data.solution,
      reflection: data.reflection,
      linkedTaskIds: links.taskIds,
      linkedSubtaskIds: links.subtaskIds,
    },
  });
}

export async function createWeeklyInsight(userId: string, date = new Date()) {
  const weekStart = startOfWeek(date);
  const context = await buildWeeklyContext(userId, weekStart);
  const aiInsight = await generateWeeklyJournalInsight({
    weekLabel: `${weekStart.toDateString()} - ${addDays(weekStart, 6).toDateString()}`,
    studiedTasks: context.studiedTasks.map((task) => task.title),
    avoidedSubjects: context.avoidedSubjects,
    bestFocusHours: context.bestFocusHours,
    lowQualitySessions: context.lowQualitySessions,
    strongestImprovementArea: context.strongestImprovementArea,
    repeatedlyFlaggedConcept: context.repeatedlyFlaggedConcept,
    weeklyWins: context.weeklyWins,
    journalReflections: context.journalReflections,
  });

  return prisma.journalEntry.upsert({
    where: { userId_type_entryDate: { userId, type: "weekly", entryDate: weekStart } },
    create: {
      userId,
      type: "weekly",
      entryDate: weekStart,
      reflection: aiInsight.summary,
      weeklyWins: aiInsight.weeklyWins,
      aiInsight,
      linkedTaskIds: context.linkedTaskIds,
      linkedSubtaskIds: context.linkedSubtaskIds,
    },
    update: {
      reflection: aiInsight.summary,
      weeklyWins: aiInsight.weeklyWins,
      aiInsight,
      linkedTaskIds: context.linkedTaskIds,
      linkedSubtaskIds: context.linkedSubtaskIds,
    },
  });
}

async function getStudyLinksForDay(userId: string, date: Date) {
  const sessions = await prisma.focusSession.findMany({
    where: {
      userId,
      startedAt: { gte: date, lt: addDays(date, 1) },
      status: "completed",
    },
    select: { subtaskId: true, subtask: { select: { taskId: true } } },
  });

  return {
    taskIds: unique(sessions.map((session) => session.subtask.taskId)),
    subtaskIds: unique(sessions.map((session) => session.subtaskId)),
  };
}

async function buildWeeklyContext(userId: string, weekStart: Date) {
  const weekEnd = addDays(weekStart, 7);
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);

  const [sessions, snapshots, challenges, goals, dailyEntries, flaggedConcepts] =
    await Promise.all([
      prisma.focusSession.findMany({
        where: {
          userId,
          startedAt: { gte: weekStart, lt: weekEnd },
          status: "completed",
        },
        orderBy: { startedAt: "asc" },
        include: {
          subtask: {
            include: {
              task: { include: { roadmap: { include: { goal: true } } } },
            },
          },
        },
      }),
      prisma.understandingSnapshot.findMany({
        where: { userId, createdAt: { gte: weekStart, lt: weekEnd } },
        orderBy: { delta: "desc" },
        take: 20,
        include: { subtask: true },
      }),
      prisma.challenge.findMany({
        where: { userId, submittedAt: { gte: weekStart, lt: weekEnd } },
        orderBy: { submittedAt: "desc" },
        take: 20,
        include: { subtask: true },
      }),
      prisma.goal.findMany({
        where: { userId, archived: false },
        include: { roadmaps: { include: { tasks: true } } },
      }),
      prisma.journalEntry.findMany({
        where: { userId, type: "daily", entryDate: { gte: weekStart, lt: weekEnd } },
        orderBy: { entryDate: "asc" },
      }),
      prisma.concept.findMany({
        where: {
          userId,
          subtasks: {
            some: {
              subtask: {
                status: { in: ["flagged", "needs_revision"] },
              },
            },
          },
        },
        take: 8,
        include: { subtasks: { include: { subtask: true } } },
      }),
    ]);

  const studiedTasksMap = new Map<
    string,
    { id: string; title: string; roadmap: string; goal: string; minutes: number }
  >();
  const linkedSubtaskIds = unique(sessions.map((session) => session.subtaskId));
  const linkedTaskIds = unique(sessions.map((session) => session.subtask.taskId));

  for (const session of sessions) {
    const task = session.subtask.task;
    const existing = studiedTasksMap.get(task.id);
    studiedTasksMap.set(task.id, {
      id: task.id,
      title: task.title,
      roadmap: task.roadmap.title,
      goal: task.roadmap.goal.title,
      minutes: (existing?.minutes ?? 0) + Math.round(session.durationSeconds / 60),
    });
  }

  const studiedTasks = Array.from(studiedTasksMap.values()).sort(
    (a, b) => b.minutes - a.minutes,
  );
  const studiedGoalIds = new Set(
    sessions.map((session) => session.subtask.task.roadmap.goalId),
  );
  const avoidedSubjects = goals
    .filter((goal) => !studiedGoalIds.has(goal.id))
    .flatMap((goal) => (goal.subjects.length ? goal.subjects : [goal.title]))
    .slice(0, 5);

  const hourStats = new Map<
    number,
    { minutes: number; qualityTotal: number; count: number }
  >();
  for (const session of sessions) {
    const hour = session.startedAt.getHours();
    const current = hourStats.get(hour) ?? { minutes: 0, qualityTotal: 0, count: 0 };
    current.minutes += Math.round(session.durationSeconds / 60);
    current.qualityTotal += session.qualityRating ?? 3;
    current.count += 1;
    hourStats.set(hour, current);
  }

  const bestFocusHours = Array.from(hourStats.entries())
    .sort((a, b) => {
      const aScore = a[1].minutes + (a[1].qualityTotal / a[1].count) * 10;
      const bScore = b[1].minutes + (b[1].qualityTotal / b[1].count) * 10;
      return bScore - aScore;
    })
    .slice(0, 3)
    .map(([hour, stat]) => `${labelHour(hour)} (${stat.minutes}m studied)`);

  const lowQualitySessions = sessions
    .filter((session) => (session.qualityRating ?? 5) <= 2 || session.confusionFlag)
    .slice(0, 5)
    .map((session) => `${session.subtask.title} felt rough or confusing`);

  const strongestSnapshot = snapshots[0];
  const strongestImprovementArea = strongestSnapshot
    ? `${strongestSnapshot.subtask.title}: ${strongestSnapshot.before}/10 to ${strongestSnapshot.after}/10`
    : "Not enough understanding ratings yet";

  const repeatedlyFlaggedConcept =
    flaggedConcepts[0]?.label ??
    sessions.find((session) => session.confusionFlag)?.subtask.title ??
    "No repeated flagged concept yet";

  const passedChallenges = challenges.filter((challenge) => challenge.passed).length;
  const totalMinutes = sessions.reduce(
    (sum, session) => sum + Math.round(session.durationSeconds / 60),
    0,
  );
  const weeklyWins = [
    sessions.length ? `${sessions.length} focused sessions completed` : null,
    totalMinutes ? `${totalMinutes} minutes invested with context saved` : null,
    strongestSnapshot?.delta
      ? `${strongestSnapshot.subtask.title} improved by ${strongestSnapshot.delta} points`
      : null,
    passedChallenges
      ? `${passedChallenges} challenge${passedChallenges === 1 ? "" : "s"} passed`
      : null,
    dailyEntries.length
      ? `${dailyEntries.length} reflection day${dailyEntries.length === 1 ? "" : "s"} logged`
      : null,
  ].filter(Boolean) as string[];

  const linkedToday = sessions
    .filter((session) => session.startedAt >= today && session.startedAt < tomorrow)
    .map((session) => ({
      id: session.subtask.task.id,
      title: session.subtask.task.title,
      subtask: session.subtask.title,
      goal: session.subtask.task.roadmap.goal.title,
    }));

  const journalReflections = dailyEntries
    .flatMap((entry) => [entry.problem, entry.solution, entry.reflection])
    .filter(Boolean) as string[];

  return {
    studiedTasks,
    linkedToday,
    linkedTaskIds,
    linkedSubtaskIds,
    avoidedSubjects,
    bestFocusHours,
    lowQualitySessions,
    strongestImprovementArea,
    repeatedlyFlaggedConcept,
    weeklyWins,
    journalReflections,
  };
}

export type JournalDashboard = Awaited<ReturnType<typeof getJournalDashboard>>;
export type JournalWeeklyContext = WeeklyContext;
