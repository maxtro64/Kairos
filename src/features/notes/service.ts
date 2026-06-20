import type { NoteTemplate } from "@/generated/prisma/client";
import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { noteTemplates } from "@/features/notes/templates";

type ListNotesOptions = {
  take?: number;
  skip?: number;
  q?: string;
  subtaskId?: string;
  focusSessionId?: string;
};

function sanitizeText(value: string) {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/\bon\w+\s*=/gi, "")
    .trim();
}

function sanitizeJson(value: unknown): Prisma.InputJsonValue {
  if (value === null) {
    return "" as Prisma.InputJsonValue;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return (typeof value === "string" ? sanitizeText(value) : value) as Prisma.InputJsonValue;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeJson(item)) as unknown as Prisma.InputJsonValue;
  }

  if (typeof value === "object") {
    const cleaned: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (/^on/i.test(key)) continue;
      if (key === "src" && typeof item === "string") {
        const src = item.trim();
        if (!src.startsWith("https://") && !src.startsWith("data:image/")) continue;
      }
      cleaned[key] = sanitizeJson(item);
    }
    return cleaned as Prisma.InputJsonValue;
  }

  return "" as Prisma.InputJsonValue;
}

export async function listNotesContext(userId: string, options: ListNotesOptions = {}) {
  const take = Math.min(Math.max(options.take ?? 30, 1), 50);
  const skip = Math.max(options.skip ?? 0, 0);
  const query = options.q?.trim();
  const notesWhere: Prisma.NoteWhereInput = {
    userId,
    ...(options.subtaskId ? { subtaskId: options.subtaskId } : {}),
    ...(options.focusSessionId ? { focusSessionId: options.focusSessionId } : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { contentText: { contains: query, mode: "insensitive" } },
            { subtask: { title: { contains: query, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [subtasks, notes, activeSession] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { createdAt: "desc" },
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
    prisma.note.findMany({
      where: notesWhere,
      orderBy: { updatedAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        title: true,
        template: true,
        updatedAt: true,
        subtask: {
          select: {
            title: true,
            task: {
              select: {
                title: true,
                roadmap: { select: { title: true, goal: { select: { title: true } } } },
              },
            },
          },
        },
        focusSession: { select: { id: true, startedAt: true, status: true } },
        _count: { select: { assets: true } },
      },
    }),
    prisma.focusSession.findFirst({
      where: { userId, status: { in: ["running", "paused"] } },
      orderBy: { startedAt: "desc" },
      select: { id: true, subtaskId: true },
    }),
  ]);

  return {
    subtasks: subtasks.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      taskTitle: subtask.task.title,
      roadmapTitle: subtask.task.roadmap.title,
      goalTitle: subtask.task.roadmap.goal.title,
    })),
    notes,
    activeSession,
  };
}

export async function getNote(userId: string, noteId: string) {
  return prisma.note.findFirst({
    where: { id: noteId, userId },
    include: {
      subtask: {
        include: { task: { include: { roadmap: { include: { goal: true } } } } },
      },
      assets: true,
      focusSession: { select: { id: true, startedAt: true, status: true } },
    },
  });
}

export async function createNote(
  userId: string,
  data: {
    subtaskId: string;
    focusSessionId?: string | null;
    template: NoteTemplate;
  },
) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: data.subtaskId, task: { roadmap: { goal: { userId } } } },
    select: { id: true },
  });

  if (!subtask) {
    throw new Error("Subtask not found");
  }

  const focusSessionId = data.focusSessionId
    ? (
        await prisma.focusSession.findFirst({
          where: { id: data.focusSessionId, userId, subtaskId: data.subtaskId },
          select: { id: true },
        })
      )?.id
    : null;

  const template = noteTemplates[data.template];

  return prisma.note.create({
    data: {
      userId,
      subtaskId: data.subtaskId,
      focusSessionId,
      template: data.template,
      title: template.title,
      contentJson: { type: "doc", content: [] },
      contentText: "",
    },
  });
}

export async function updateNote(
  userId: string,
  noteId: string,
  data: {
    title: string;
    contentJson: Prisma.InputJsonValue;
    contentText: string;
    manual: boolean;
  },
) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { id: true },
  });

  if (!note) {
    throw new Error("Note not found");
  }

  const now = new Date();

  return prisma.note.update({
    where: { id: noteId },
    data: {
      title: sanitizeText(data.title) || "Untitled note",
      contentJson: sanitizeJson(data.contentJson),
      contentText: sanitizeText(data.contentText).slice(0, 200000),
      manualSavedAt: data.manual ? now : undefined,
      lastAutosavedAt: data.manual ? undefined : now,
    },
  });
}

export async function deleteNote(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { id: true },
  });

  if (!note) {
    throw new Error("Note not found");
  }

  await prisma.note.delete({ where: { id: noteId } });
  return { deleted: true };
}
