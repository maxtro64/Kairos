import type { CalendarEventType } from "@/features/calendar/validation";
import { getTodayMission } from "@/features/mission/service";
import { prisma } from "@/lib/prisma";

export type CalendarEventKind =
  | CalendarEventType
  | "focus_session"
  | "revision_due"
  | "challenge_ready"
  | "mission_history";

export type CalendarEvent = {
  id: string;
  sourceId: string;
  type: CalendarEventKind;
  title: string;
  date: Date;
  endDate?: Date | null;
  description?: string | null;
  href?: string;
  editable: boolean;
  color: "focus" | "revision" | "challenge" | "ai" | "warning" | "muted";
  meta?: Record<string, unknown>;
};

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

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function parseMonth(month?: string | null) {
  if (!month) return startOfMonth(new Date());
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(year, monthIndex - 1, 1);
}

function endOfMonthGrid(monthStart: Date) {
  return addDays(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1), 7);
}

function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function eventId(prefix: "block" | "milestone", id: string) {
  return `${prefix}:${id}`;
}

export function parseEditableEventId(eventIdValue: string) {
  const [type, id] = eventIdValue.split(":");
  if ((type !== "block" && type !== "milestone") || !id) {
    throw new Error("Calendar event not found");
  }

  return { type, id };
}

export async function getCalendar(userId: string, month?: string | null) {
  const monthStart = parseMonth(month);
  const rangeStart = addDays(startOfDay(monthStart), -7);
  const rangeEnd = endOfMonthGrid(monthStart);
  const todayMission = await getTodayMission(userId).catch(() => null);

  const [
    blocks,
    milestones,
    deadlineGoals,
    focusSessions,
    conceptRevisions,
    masteryVerifications,
    generatedChallenges,
    missionFocusDays,
    missionChallengeDays,
  ] = await Promise.all([
    prisma.studyBlock.findMany({
      where: { userId, scheduledDate: { gte: rangeStart, lt: rangeEnd } },
      orderBy: [{ scheduledDate: "asc" }, { startMinutes: "asc" }],
      include: { task: { include: { roadmap: { include: { goal: true } } } } },
    }),
    prisma.milestone.findMany({
      where: { userId, dueDate: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { dueDate: "asc" },
      include: { goal: true },
    }),
    prisma.goal.findMany({
      where: { userId, archived: false, deadline: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { deadline: "asc" },
      select: { id: true, title: true, deadline: true },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed", startedAt: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { startedAt: "asc" },
      include: { subtask: { include: { task: { include: { roadmap: { include: { goal: true } } } } } } },
    }),
    prisma.conceptMastery.findMany({
      where: { userId, nextRevisionAt: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { nextRevisionAt: "asc" },
      include: { concept: true },
    }),
    prisma.masteryRecord.findMany({
      where: { userId, nextVerificationAt: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { nextVerificationAt: "asc" },
      include: { subtask: { include: { task: { include: { roadmap: true } } } } },
    }),
    prisma.challenge.findMany({
      where: { userId, status: "generated", createdAt: { gte: rangeStart, lt: rangeEnd } },
      orderBy: { createdAt: "asc" },
      include: { subtask: true },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed", startedAt: { gte: rangeStart, lt: rangeEnd } },
      select: { startedAt: true, durationSeconds: true },
    }),
    prisma.challenge.findMany({
      where: {
        userId,
        status: { in: ["passed", "failed", "submitted"] },
        submittedAt: { gte: rangeStart, lt: rangeEnd },
      },
      select: { submittedAt: true },
    }),
  ]);

  const events: CalendarEvent[] = [
    ...blocks.map((block): CalendarEvent => ({
      id: eventId("block", block.id),
      sourceId: block.id,
      type: "study_block",
      title: block.title,
      date: block.scheduledDate,
      description: block.task
        ? `${block.task.roadmap.goal.title} / ${block.task.roadmap.title}`
        : "Planned study block",
      href: block.taskId ? `/tasks?taskId=${block.taskId}` : "/planning",
      editable: true,
      color: "ai",
      meta: {
        taskId: block.taskId,
        startMinutes: block.startMinutes,
        durationMinutes: block.durationMinutes,
        status: block.status,
        time: minutesToTime(block.startMinutes),
      },
    })),
    ...milestones.map((milestone): CalendarEvent => ({
      id: eventId("milestone", milestone.id),
      sourceId: milestone.id,
      type: milestone.type,
      title: milestone.title,
      date: milestone.dueDate,
      description: milestone.goal?.title ?? (milestone.examMode ? "Exam mode" : "Milestone"),
      href: milestone.goalId ? `/goals?goalId=${milestone.goalId}` : "/planning",
      editable: true,
      color: milestone.type === "exam" ? "challenge" : "warning",
      meta: { goalId: milestone.goalId, examMode: milestone.examMode },
    })),
    ...deadlineGoals.map((goal): CalendarEvent => ({
      id: `goal-deadline:${goal.id}`,
      sourceId: goal.id,
      type: "deadline",
      title: `${goal.title} deadline`,
      date: goal.deadline!,
      description: "Goal deadline",
      href: `/goals?goalId=${goal.id}`,
      editable: false,
      color: "warning",
    })),
    ...focusSessions.map((session): CalendarEvent => ({
      id: `focus:${session.id}`,
      sourceId: session.id,
      type: "focus_session",
      title: session.subtask.title,
      date: session.startedAt,
      endDate: session.endedAt,
      description: `${Math.round(session.durationSeconds / 60)} min focus / ${session.subtask.task.roadmap.goal.title}`,
      href: `/focus?subtaskId=${session.subtaskId}`,
      editable: false,
      color: "focus",
      meta: {
        durationMinutes: Math.round(session.durationSeconds / 60),
        qualityRating: session.qualityRating,
        confusionFlag: session.confusionFlag,
      },
    })),
    ...conceptRevisions.map((concept): CalendarEvent => ({
      id: `revision-concept:${concept.id}`,
      sourceId: concept.id,
      type: "revision_due",
      title: `Revise ${concept.concept.label}`,
      date: concept.nextRevisionAt!,
      description: `Understanding ${concept.understandingScore}% / retention ${concept.retentionScore}%`,
      href: "/revision",
      editable: false,
      color: "revision",
      meta: {
        confidenceScore: concept.confidenceScore,
        retentionScore: concept.retentionScore,
        understandingScore: concept.understandingScore,
      },
    })),
    ...masteryVerifications.map((record): CalendarEvent => ({
      id: `revision-mastery:${record.id}`,
      sourceId: record.id,
      type: "revision_due",
      title: `${record.subtask.title} verification`,
      date: record.nextVerificationAt!,
      description: `Retention check for ${record.subtask.task.roadmap.title}`,
      href: "/revision",
      editable: false,
      color: "revision",
      meta: {
        confidenceScore: record.confidenceScore,
        retentionScore: record.retentionScore,
        understandingScore: record.understandingScore,
      },
    })),
    ...generatedChallenges.map((challenge): CalendarEvent => ({
      id: `challenge:${challenge.id}`,
      sourceId: challenge.id,
      type: "challenge_ready",
      title: challenge.title,
      date: challenge.createdAt,
      description: `${challenge.subtask.title} / difficulty ${challenge.difficulty}`,
      href: "/challenges",
      editable: false,
      color: "challenge",
      meta: { difficulty: challenge.difficulty, challengeType: challenge.type },
    })),
    ...buildMissionHistoryEvents(missionFocusDays, missionChallengeDays),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  return {
    monthStart,
    rangeStart,
    rangeEnd,
    todayMission,
    events,
    legend: [
      { type: "focus_session", label: "Focus sessions", color: "focus" },
      { type: "revision_due", label: "Revision due", color: "revision" },
      { type: "challenge_ready", label: "Challenge ready", color: "challenge" },
      { type: "exam", label: "Exams/deadlines", color: "warning" },
      { type: "study_block", label: "Planned blocks", color: "ai" },
      { type: "mission_history", label: "Mission history", color: "muted" },
    ],
  };
}

function buildMissionHistoryEvents(
  focusSessions: Array<{ startedAt: Date; durationSeconds: number }>,
  challenges: Array<{ submittedAt: Date | null }>,
) {
  const byDay = new Map<string, { date: Date; focusMinutes: number; challenges: number }>();
  for (const session of focusSessions) {
    const key = startOfDay(session.startedAt).toISOString();
    const current = byDay.get(key) ?? {
      date: startOfDay(session.startedAt),
      focusMinutes: 0,
      challenges: 0,
    };
    current.focusMinutes += Math.round(session.durationSeconds / 60);
    byDay.set(key, current);
  }
  for (const challenge of challenges) {
    if (!challenge.submittedAt) continue;
    const key = startOfDay(challenge.submittedAt).toISOString();
    const current = byDay.get(key) ?? {
      date: startOfDay(challenge.submittedAt),
      focusMinutes: 0,
      challenges: 0,
    };
    current.challenges += 1;
    byDay.set(key, current);
  }

  return [...byDay.values()].map((item): CalendarEvent => ({
    id: `mission-history:${item.date.toISOString().slice(0, 10)}`,
    sourceId: item.date.toISOString(),
    type: "mission_history",
    title: "Mission activity",
    date: item.date,
    description: `${item.focusMinutes} focus min / ${item.challenges} challenges`,
    href: "/dashboard",
    editable: false,
    color: "muted",
    meta: item,
  }));
}

export async function createCalendarEvent(
  userId: string,
  data: {
    type: CalendarEventType;
    title: string;
    date: Date;
    taskId?: string | null;
    goalId?: string | null;
    startMinutes: number;
    durationMinutes: number;
    examMode: boolean;
  },
) {
  if (data.type === "study_block") {
    if (data.taskId) {
      const task = await prisma.task.findFirst({
        where: { id: data.taskId, roadmap: { goal: { userId } } },
        select: { id: true },
      });
      if (!task) throw new Error("Task not found");
    }

    const block = await prisma.studyBlock.create({
      data: {
        userId,
        taskId: data.taskId ?? null,
        title: data.title,
        scheduledDate: data.date,
        startMinutes: data.startMinutes,
        durationMinutes: data.durationMinutes,
      },
    });
    return { id: eventId("block", block.id), event: block };
  }

  if (data.goalId) {
    const goal = await prisma.goal.findFirst({
      where: { id: data.goalId, userId },
      select: { id: true },
    });
    if (!goal) throw new Error("Goal not found");
  }

  const milestone = await prisma.milestone.create({
    data: {
      userId,
      goalId: data.goalId ?? null,
      title: data.title,
      type: data.type,
      dueDate: data.date,
      examMode: data.examMode || data.type === "exam" || data.type === "deadline",
    },
  });
  return { id: eventId("milestone", milestone.id), event: milestone };
}

export async function updateCalendarEvent(
  userId: string,
  eventIdValue: string,
  data: {
    title?: string;
    date?: Date;
    taskId?: string | null;
    goalId?: string | null;
    startMinutes?: number;
    durationMinutes?: number;
    status?: "planned" | "completed" | "skipped";
    examMode?: boolean;
  },
) {
  const parsed = parseEditableEventId(eventIdValue);

  if (parsed.type === "block") {
    const block = await prisma.studyBlock.findFirst({
      where: { id: parsed.id, userId },
      select: { id: true },
    });
    if (!block) throw new Error("Study block not found");

    if (data.taskId) {
      const task = await prisma.task.findFirst({
        where: { id: data.taskId, roadmap: { goal: { userId } } },
        select: { id: true },
      });
      if (!task) throw new Error("Task not found");
    }

    return prisma.studyBlock.update({
      where: { id: parsed.id },
      data: {
        title: data.title,
        scheduledDate: data.date,
        taskId: data.taskId,
        startMinutes: data.startMinutes,
        durationMinutes: data.durationMinutes,
        status: data.status,
      },
    });
  }

  const milestone = await prisma.milestone.findFirst({
    where: { id: parsed.id, userId },
    select: { id: true },
  });
  if (!milestone) throw new Error("Milestone not found");

  if (data.goalId) {
    const goal = await prisma.goal.findFirst({
      where: { id: data.goalId, userId },
      select: { id: true },
    });
    if (!goal) throw new Error("Goal not found");
  }

  return prisma.milestone.update({
    where: { id: parsed.id },
    data: {
      title: data.title,
      dueDate: data.date,
      goalId: data.goalId,
      examMode: data.examMode,
    },
  });
}

export async function deleteCalendarEvent(userId: string, eventIdValue: string) {
  const parsed = parseEditableEventId(eventIdValue);

  if (parsed.type === "block") {
    const deleted = await prisma.studyBlock.deleteMany({
      where: { id: parsed.id, userId },
    });
    if (deleted.count === 0) throw new Error("Study block not found");
    return { deleted: true };
  }

  const deleted = await prisma.milestone.deleteMany({
    where: { id: parsed.id, userId },
  });
  if (deleted.count === 0) throw new Error("Milestone not found");
  return { deleted: true };
}
