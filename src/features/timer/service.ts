import { recalculateAchievements } from "@/features/achievements/badge-engine";
import { createDoubtFromFocusSession } from "@/features/doubts/service";
import { recalculateFromTask } from "@/features/roadmap/service";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

function secondsBetween(start: Date, end: Date) {
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
}

function liveDuration(session: {
  status: string;
  startedAt: Date;
  pausedAt: Date | null;
  accumulatedSeconds: number;
}) {
  if (session.status === "running") {
    return session.accumulatedSeconds + secondsBetween(session.startedAt, new Date());
  }

  return session.accumulatedSeconds;
}

export async function listFocusContext(userId: string) {
  const [subtasks, activeSession, previousSessions] = await Promise.all([
    prisma.subtask.findMany({
      where: {
        task: {
          roadmap: {
            goal: { userId, archived: false },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        status: true,
        progress: true,
        _count: { select: { notes: true, challenges: true } },
        challenges: {
          where: { status: "generated" },
          take: 1,
          select: { id: true },
        },
        masteryRecords: {
          where: { userId },
          take: 1,
          select: { belt: true, confidenceScore: true, retentionScore: true },
        },
        task: {
          select: {
            id: true,
            title: true,
            roadmap: {
              select: {
                id: true,
                title: true,
                goal: { select: { id: true, title: true } },
              },
            },
          },
        },
      },
    }),
    prisma.focusSession.findFirst({
      where: { userId, status: { in: ["running", "paused"] } },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        userId: true,
        subtaskId: true,
        status: true,
        startedAt: true,
        pausedAt: true,
        endedAt: true,
        accumulatedSeconds: true,
        durationSeconds: true,
        quickNote: true,
        qualityRating: true,
        confusionFlag: true,
        lastSavedAt: true,
        subtask: {
          select: {
            id: true,
            title: true,
            task: {
              select: {
                id: true,
                title: true,
                roadmap: {
                  select: {
                    id: true,
                    title: true,
                    goal: { select: { id: true, title: true } },
                  },
                },
              },
            },
          },
        },
        notes: {
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { id: true, contentText: true, updatedAt: true },
        },
      },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed" },
      orderBy: { startedAt: "desc" },
      take: 12,
      select: {
        id: true,
        userId: true,
        subtaskId: true,
        status: true,
        startedAt: true,
        pausedAt: true,
        endedAt: true,
        accumulatedSeconds: true,
        durationSeconds: true,
        quickNote: true,
        qualityRating: true,
        confusionFlag: true,
        lastSavedAt: true,
        subtask: {
          select: {
            id: true,
            title: true,
            task: {
              select: {
                id: true,
                title: true,
                roadmap: {
                  select: {
                    id: true,
                    title: true,
                    goal: { select: { id: true, title: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    subtasks: subtasks.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      status: subtask.status,
      progress: subtask.progress,
      notesCount: subtask._count.notes,
      challengesCount: subtask._count.challenges,
      challengeReady: subtask.challenges.length > 0,
      belt: subtask.masteryRecords[0]?.belt ?? "white",
      confidenceScore: subtask.masteryRecords[0]?.confidenceScore ?? subtask.progress,
      retentionScore: subtask.masteryRecords[0]?.retentionScore ?? 0,
      taskId: subtask.task.id,
      taskTitle: subtask.task.title,
      roadmapId: subtask.task.roadmap.id,
      roadmapTitle: subtask.task.roadmap.title,
      goalId: subtask.task.roadmap.goal.id,
      goalTitle: subtask.task.roadmap.goal.title,
    })),
    activeSession: activeSession
      ? { ...activeSession, durationSeconds: liveDuration(activeSession) }
      : null,
    previousSessions,
  };
}

export async function getActiveFocusSession(userId: string) {
  const session = await prisma.focusSession.findFirst({
    where: { userId, status: { in: ["running", "paused"] } },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      userId: true,
      subtaskId: true,
      status: true,
      startedAt: true,
      pausedAt: true,
      endedAt: true,
      accumulatedSeconds: true,
      durationSeconds: true,
      quickNote: true,
      qualityRating: true,
      confusionFlag: true,
      lastSavedAt: true,
      subtask: {
        select: {
          title: true,
          task: {
            select: {
              title: true,
              roadmap: {
                select: {
                  title: true,
                  goal: { select: { title: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  return session ? { ...session, durationSeconds: liveDuration(session) } : null;
}

export async function startFocusSession(
  userId: string,
  data: { subtaskId: string; quickNote?: string | null },
) {
  return prisma.$transaction(async (tx) => {
    const subtask = await tx.subtask.findFirst({
      where: {
        id: data.subtaskId,
        task: { roadmap: { goal: { userId } } },
      },
      select: { id: true },
    });

    if (!subtask) {
      throw new Error("Subtask not found");
    }

    await tx.focusSession.updateMany({
      where: { userId, status: { in: ["running", "paused"] } },
      data: { status: "abandoned", endedAt: new Date(), lastSavedAt: new Date() },
    });

    const currentSubtask = await tx.subtask.findUnique({
      where: { id: data.subtaskId },
      select: { progress: true },
    });

    await tx.subtask.update({
      where: { id: data.subtaskId },
      data: { status: "learning", progress: Math.max(currentSubtask?.progress ?? 0, 35) },
    });

    return tx.focusSession.create({
      data: {
        userId,
        subtaskId: data.subtaskId,
        quickNote: data.quickNote,
      },
      include: {
        subtask: {
          include: {
            task: {
              include: {
                roadmap: {
                  include: { goal: true },
                },
              },
            },
          },
        },
        notes: {
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { id: true, contentText: true, updatedAt: true },
        },
      },
    });
  });
}

export async function saveFocusSessionNote(
  userId: string,
  sessionId: string,
  data: { title?: string; contentText: string },
) {
  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId },
    include: { subtask: { select: { id: true, title: true } } },
  });

  if (!session) throw new Error("Session not found");

  const existingNote = await prisma.note.findFirst({
    where: { userId, focusSessionId: session.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });
  const noteData = {
    title: data.title?.trim() || `${session.subtask.title} focus notes`,
    contentText: data.contentText,
    contentJson: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: data.contentText }] }],
    },
    lastAutosavedAt: new Date(),
  };

  if (existingNote) {
    return prisma.note.update({
      where: { id: existingNote.id },
      data: noteData,
    });
  }

  return prisma.note.create({
    data: {
      userId,
      subtaskId: session.subtaskId,
      focusSessionId: session.id,
      template: "concept_note",
      ...noteData,
    },
  });
}

export async function addFocusSessionDoubt(
  userId: string,
  sessionId: string,
  data: { doubt: string },
) {
  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId },
    include: { subtask: { select: { id: true, title: true } } },
  });

  if (!session) throw new Error("Session not found");

  const doubt = await createDoubtFromFocusSession(userId, sessionId, data);

  return doubt;
}

export async function markFocusWeakArea(userId: string, sessionId: string) {
  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId },
    select: { id: true, subtaskId: true },
  });

  if (!session) throw new Error("Session not found");

  await prisma.focusSession.update({
    where: { id: session.id },
    data: { confusionFlag: true, lastSavedAt: new Date() },
  });

  return prisma.subtask.update({
    where: { id: session.subtaskId },
    data: { status: "needs_revision", progress: 55 },
  });
}

export async function updateFocusSession(
  userId: string,
  sessionId: string,
  data: {
    action: "pause" | "resume" | "autosave" | "end";
    quickNote?: string | null;
    qualityRating?: number | null;
    confusionFlag?: boolean;
  },
) {
  const result = await prisma.$transaction(async (tx) => {
    const session = await tx.focusSession.findFirst({
      where: { id: sessionId, userId },
      include: { subtask: { include: { task: { select: { id: true } } } } },
    });

    if (!session) {
      throw new Error("Session not found");
    }

    const now = new Date();
    const patch = {
      quickNote: data.quickNote,
      qualityRating: data.qualityRating,
      confusionFlag: data.confusionFlag,
      lastSavedAt: now,
    };

    if (data.action === "pause" && session.status === "running") {
      const accumulatedSeconds =
        session.accumulatedSeconds + secondsBetween(session.startedAt, now);
      return tx.focusSession.update({
        where: { id: sessionId },
        data: {
          ...patch,
          status: "paused",
          pausedAt: now,
          accumulatedSeconds,
          durationSeconds: accumulatedSeconds,
        },
      });
    }

    if (data.action === "resume" && session.status === "paused") {
      return tx.focusSession.update({
        where: { id: sessionId },
        data: {
          ...patch,
          status: "running",
          startedAt: now,
          pausedAt: null,
        },
      });
    }

    if (data.action === "end") {
      const durationSeconds =
        session.status === "running"
          ? session.accumulatedSeconds + secondsBetween(session.startedAt, now)
          : session.accumulatedSeconds;

      const currentProgress = session.subtask.progress;
      const endProgress = data.confusionFlag
        ? Math.max(currentProgress, 55)
        : Math.max(currentProgress, 35);

      await tx.subtask.update({
        where: { id: session.subtaskId },
        data: {
          status: data.confusionFlag ? "needs_revision" : "learning",
          progress: endProgress,
        },
      });

      // Upsert mastery record with session evidence
      await tx.masteryRecord.upsert({
        where: { userId_subtaskId: { userId, subtaskId: session.subtaskId } },
        create: {
          userId,
          subtaskId: session.subtaskId,
          belt: "white",
          confidenceScore: data.confusionFlag ? 30 : 40,
          retentionScore: 35,
          understandingScore: data.confusionFlag ? 30 : 40,
          evidenceCount: 1,
        },
        update: {
          evidenceCount: { increment: 1 },
          ...(data.confusionFlag
            ? { confidenceScore: { decrement: 5 } }
            : { confidenceScore: { increment: 3 }, understandingScore: { increment: 2 } }),
        },
      });

      // Create session evidence
      await tx.masteryEvidence.create({
        data: {
          userId,
          subtaskId: session.subtaskId,
          type: "SESSION_EVIDENCE",
          evidence: data.confusionFlag
            ? `Focus session completed with confusion flag. Duration: ${Math.round(durationSeconds / 60)}min.`
            : `Focus session completed. Duration: ${Math.round(durationSeconds / 60)}min. Quality: ${data.qualityRating ?? "unrated"}.`,
          confidenceContribution: data.confusionFlag ? -5 : 3,
        },
      });

      if (data.confusionFlag) {
        await tx.notification.upsert({
          where: {
            userId_dedupeKey: {
              userId,
              dedupeKey: `focus_confusion:${sessionId}`,
            },
          },
          create: {
            userId,
            type: "weak_area_resurfaced",
            title: "Weak area captured",
            body: `Kairos marked "${session.subtask.title}" for revision after your focus session.`,
            actionHref: `/revision?subtaskId=${session.subtaskId}&source=focus`,
            dedupeKey: `focus_confusion:${sessionId}`,
            scheduledFor: now,
          },
          update: {
            body: `Kairos marked "${session.subtask.title}" for revision after your focus session.`,
            scheduledFor: now,
          },
        });
      }

      // Propagate progress up through task → roadmap → goal
      await recalculateFromTask(tx, session.subtask.task.id);

      const updated = await tx.focusSession.update({
        where: { id: sessionId },
        data: {
          ...patch,
          status: "completed",
          endedAt: now,
          durationSeconds,
          accumulatedSeconds: durationSeconds,
        },
      });

      return updated;
    }

    return tx.focusSession.update({
      where: { id: sessionId },
      data: {
        ...patch,
        durationSeconds: liveDuration(session),
      },
    });
  });

  // Best-effort achievement recalculation outside the transaction
  if (data.action === "end") {
    recalculateAchievements(userId).catch((error) =>
      logger.warn("Achievement recalculation after focus end failed", { error }),
    );
  }

  return result;
}
