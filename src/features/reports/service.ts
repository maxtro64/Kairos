import { prisma } from "@/lib/prisma";

export type ReportScope = "subtask" | "monthly" | "semester";

export type ReportNote = {
  id: string;
  title: string;
  contentText: string;
  contentJson: unknown;
  updatedAt: Date;
  assets: Array<{ url: string; mimeType: string; fileName: string | null }>;
  path: {
    goal: string;
    roadmap: string;
    task: string;
    subtask: string;
  };
};

export type LearningReport = {
  title: string;
  scope: ReportScope;
  generatedAt: Date;
  rangeLabel: string;
  summary: {
    timeInvestedMinutes: number;
    sessionCount: number;
    averageQuality: number | null;
    flaggedConcepts: string[];
  };
  notes: ReportNote[];
};

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function startOfMonth(month?: string) {
  if (!month) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(year, monthIndex - 1, 1);
}

function formatRange(start: Date, end: Date) {
  return `${start.toLocaleDateString()} - ${new Date(end.getTime() - 1).toLocaleDateString()}`;
}

function averageQuality(sessions: Array<{ qualityRating: number | null }>) {
  const rated = sessions.filter((session) => session.qualityRating);
  if (!rated.length) return null;
  const total = rated.reduce((sum, session) => sum + (session.qualityRating ?? 0), 0);
  return Math.round((total / rated.length) * 10) / 10;
}

function mapNote(note: {
  id: string;
  title: string;
  contentText: string;
  contentJson: unknown;
  updatedAt: Date;
  assets: Array<{ url: string; mimeType: string; fileName: string | null }>;
  subtask: {
    title: string;
    task: { title: string; roadmap: { title: string; goal: { title: string } } };
  };
}): ReportNote {
  return {
    id: note.id,
    title: note.title,
    contentText: note.contentText,
    contentJson: note.contentJson,
    updatedAt: note.updatedAt,
    assets: note.assets,
    path: {
      goal: note.subtask.task.roadmap.goal.title,
      roadmap: note.subtask.task.roadmap.title,
      task: note.subtask.task.title,
      subtask: note.subtask.title,
    },
  };
}

export async function getReportsContext(userId: string) {
  const [subtasks, goals] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { updatedAt: "desc" },
      take: 80,
      select: {
        id: true,
        title: true,
        task: {
          select: {
            title: true,
            roadmap: { select: { title: true, goal: { select: { title: true } } } },
          },
        },
      },
    }),
    prisma.goal.findMany({
      where: { userId, archived: false },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  return {
    subtasks,
    goals,
    currentMonth: new Date().toISOString().slice(0, 7),
  };
}

export async function buildSubtaskReport(userId: string, subtaskId: string) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: subtaskId, task: { roadmap: { goal: { userId } } } },
    include: {
      task: { include: { roadmap: { include: { goal: true } } } },
      notes: {
        where: { userId },
        orderBy: { updatedAt: "desc" },
        include: { assets: true },
      },
      focusSessions: { where: { userId, status: "completed" } },
      conceptLinks: { include: { concept: true } },
    },
  });

  if (!subtask) throw new Error("Subtask not found");

  const flaggedConcepts = subtask.conceptLinks
    .filter(() => subtask.status === "flagged" || subtask.status === "needs_revision")
    .map((link) => link.concept.label);

  return {
    title: `${subtask.title} Learning Report`,
    scope: "subtask" as const,
    generatedAt: new Date(),
    rangeLabel: "All saved context",
    summary: {
      timeInvestedMinutes: subtask.focusSessions.reduce(
        (sum, session) => sum + Math.round(session.durationSeconds / 60),
        0,
      ),
      sessionCount: subtask.focusSessions.length,
      averageQuality: averageQuality(subtask.focusSessions),
      flaggedConcepts,
    },
    notes: subtask.notes.map((note) =>
      mapNote({
        ...note,
        subtask: {
          title: subtask.title,
          task: {
            title: subtask.task.title,
            roadmap: {
              title: subtask.task.roadmap.title,
              goal: { title: subtask.task.roadmap.goal.title },
            },
          },
        },
      }),
    ),
  };
}

export async function buildRangeReport(
  userId: string,
  scope: "monthly" | "semester",
  start: Date,
) {
  const end = scope === "monthly" ? addMonths(start, 1) : addMonths(start, 6);
  const [notes, sessions, concepts] = await Promise.all([
    prisma.note.findMany({
      where: { userId, updatedAt: { gte: start, lt: end } },
      orderBy: { updatedAt: "desc" },
      take: 80,
      include: {
        assets: true,
        subtask: {
          include: { task: { include: { roadmap: { include: { goal: true } } } } },
        },
      },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed", startedAt: { gte: start, lt: end } },
    }),
    prisma.concept.findMany({
      where: {
        userId,
        subtasks: {
          some: { subtask: { status: { in: ["flagged", "needs_revision"] } } },
        },
      },
      take: 12,
    }),
  ]);

  return {
    title: scope === "monthly" ? "Monthly Learning Report" : "Semester Learning Report",
    scope,
    generatedAt: new Date(),
    rangeLabel: formatRange(start, end),
    summary: {
      timeInvestedMinutes: sessions.reduce(
        (sum, session) => sum + Math.round(session.durationSeconds / 60),
        0,
      ),
      sessionCount: sessions.length,
      averageQuality: averageQuality(sessions),
      flaggedConcepts: concepts.map((concept) => concept.label),
    },
    notes: notes.map(mapNote),
  };
}

export function getMonthStart(month?: string) {
  return startOfMonth(month);
}
