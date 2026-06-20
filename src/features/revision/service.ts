import type { RevisionMode } from "@/generated/prisma/client";

import { startRevisionSession } from "@/features/ai/revision-service";
import { calculateRetention } from "@/features/mastery/retention-engine";
import { recalculateAchievements } from "@/features/achievements/badge-engine";
import { recalculateFromTask } from "@/features/roadmap/service";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { fmtDate } from "@/lib/dates";

export type RevisionPriority = "High" | "Medium" | "Low";

export type RevisionItem = {
  id: string;
  subtaskId: string;
  sessionId?: string;
  topic: string;
  priority: RevisionPriority;
  confidence: number;
  retentionStatus: string;
  dueAt: string;
  dueLabel: string;
  reason: string;
  source: "retention" | "weak_concept" | "failed_challenge" | "doubt" | "low_confidence" | "completed";
  path: {
    goal: string;
    roadmap: string;
    task: string;
  };
  completedAt?: string | null;
};

function clampScore(value: number | null | undefined, fallback = 45) {
  return Math.max(0, Math.min(100, value ?? fallback));
}

function priorityFromScore(score: number): RevisionPriority {
  if (score >= 80) return "High";
  if (score >= 55) return "Medium";
  return "Low";
}

function dueLabel(date: Date) {
  const now = new Date();
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  return `Due in ${diffDays} days`;
}

function itemKey(source: RevisionItem["source"], subtaskId: string) {
  return `${source}:${subtaskId}`;
}


function pushOrUpgrade(map: Map<string, RevisionItem>, item: RevisionItem) {
  const existing = map.get(item.id);
  if (!existing) {
    map.set(item.id, item);
    return;
  }

  const rank = { High: 3, Medium: 2, Low: 1 };
  if (rank[item.priority] > rank[existing.priority]) {
    map.set(item.id, { ...existing, ...item, reason: `${existing.reason}; ${item.reason}` });
  } else {
    map.set(item.id, { ...existing, reason: `${existing.reason}; ${item.reason}` });
  }
}

export async function listRevisionDue(userId: string) {
  const now = new Date();
  const [subtasks, failedChallenges, openDoubts, conceptMasteries] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        status: true,
        progress: true,
        updatedAt: true,
        masteryRecords: {
          where: { userId },
          take: 1,
          select: {
            confidenceScore: true,
            retentionScore: true,
            understandingScore: true,
            evidenceCount: true,
            lastRetentionCheckAt: true,
            nextVerificationAt: true,
            updatedAt: true,
          },
        },
        masteryEvidence: {
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true, type: true },
        },
        task: {
          select: {
            title: true,
            roadmap: { select: { title: true, goal: { select: { title: true } } } },
          },
        },
      },
    }),
    prisma.challenge.findMany({
      where: { userId, status: "failed" },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: {
        subtask: {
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
        },
      },
    }),
    prisma.doubt.findMany({
      where: { userId, status: "open" },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: {
        subtask: {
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
        },
      },
    }),
    prisma.conceptMastery.findMany({
      where: {
        userId,
        OR: [
          { nextRevisionAt: { lte: now } },
          { confidenceScore: { lt: 60 } },
          { understandingScore: { lt: 60 } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: {
        concept: {
          select: {
            label: true,
            subtasks: {
              take: 1,
              select: {
                subtask: {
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
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const items = new Map<string, RevisionItem>();

  // use shared fmtDate

  for (const subtask of subtasks) {
    const mastery = subtask.masteryRecords[0];
    const lastEvidenceAt = subtask.masteryEvidence[0]?.createdAt ?? mastery?.updatedAt ?? subtask.updatedAt;
    const retention = calculateRetention({
      currentRetentionScore: mastery?.retentionScore ?? 35,
      hasDelayedRetentionEvidence: Boolean(mastery?.lastRetentionCheckAt),
      lastEvidenceAt,
      now,
    });
    const confidence = clampScore(mastery?.confidenceScore, subtask.progress);
    const path = {
      goal: subtask.task.roadmap.goal.title,
      roadmap: subtask.task.roadmap.title,
      task: subtask.task.title,
    };

    if (
      retention.retentionStatus === "due" ||
      retention.retentionStatus === "overdue" ||
      (mastery?.nextVerificationAt && mastery.nextVerificationAt <= now)
    ) {
      pushOrUpgrade(items, {
        id: itemKey("retention", subtask.id),
        subtaskId: subtask.id,
        topic: subtask.title,
        priority: retention.retentionStatus === "overdue" ? "High" : "Medium",
        confidence,
        retentionStatus: retention.retentionStatus,
        dueAt: fmtDate(mastery?.nextVerificationAt ?? retention.nextRevisionAt),
        dueLabel: dueLabel(mastery?.nextVerificationAt ?? retention.nextRevisionAt),
        reason: "Retention evidence is due. Knowledge may be weakening without proof.",
        source: "retention",
        path,
      });
    }

    if (confidence < 65 || (mastery?.understandingScore ?? 100) < 60 || subtask.status === "needs_revision") {
      const severity = 100 - Math.min(confidence, mastery?.understandingScore ?? confidence);
      pushOrUpgrade(items, {
        id: itemKey("low_confidence", subtask.id),
        subtaskId: subtask.id,
        topic: subtask.title,
        priority: priorityFromScore(severity),
        confidence,
        retentionStatus: retention.retentionStatus,
        dueAt: fmtDate(now),
        dueLabel: "Due today",
        reason: "Confidence or understanding score is below the mastery threshold.",
        source: "low_confidence",
        path,
      });
    }
  }

  for (const challenge of failedChallenges) {
    pushOrUpgrade(items, {
      id: itemKey("failed_challenge", challenge.subtaskId),
      subtaskId: challenge.subtaskId,
      topic: challenge.subtask.title,
      priority: "High",
      confidence: clampScore(challenge.confidenceScore, 35),
      retentionStatus: "needs repair",
      dueAt: fmtDate(now),
      dueLabel: "Due today",
      reason: `Failed challenge: ${challenge.failedAreas[0] ?? challenge.feedback ?? challenge.title}`,
      source: "failed_challenge",
      path: {
        goal: challenge.subtask.task.roadmap.goal.title,
        roadmap: challenge.subtask.task.roadmap.title,
        task: challenge.subtask.task.title,
      },
    });
  }

  for (const doubt of openDoubts) {
    pushOrUpgrade(items, {
      id: itemKey("doubt", doubt.subtaskId),
      subtaskId: doubt.subtaskId,
      topic: doubt.subtask.title,
      priority: "Medium",
      confidence: 45,
      retentionStatus: "open doubt",
      dueAt: fmtDate(doubt.updatedAt),
      dueLabel: "Due today",
      reason: `Open doubt: ${doubt.title}`,
      source: "doubt",
      path: {
        goal: doubt.subtask.task.roadmap.goal.title,
        roadmap: doubt.subtask.task.roadmap.title,
        task: doubt.subtask.task.title,
      },
    });
  }

  for (const mastery of conceptMasteries) {
    const linked = mastery.concept.subtasks[0]?.subtask;
    if (!linked) continue;
    const confidence = clampScore(mastery.confidenceScore, 40);
    pushOrUpgrade(items, {
      id: itemKey("weak_concept", linked.id),
      subtaskId: linked.id,
      topic: `${linked.title} · ${mastery.concept.label}`,
      priority: priorityFromScore(100 - Math.min(confidence, mastery.understandingScore)),
      confidence,
      retentionStatus: mastery.nextRevisionAt && mastery.nextRevisionAt <= now ? "due" : "weak",
      dueAt: fmtDate(mastery.nextRevisionAt ?? now),
      dueLabel: dueLabel(mastery.nextRevisionAt ?? now),
      reason: `Weak concept signal: ${mastery.concept.label}`,
      source: "weak_concept",
      path: {
        goal: linked.task.roadmap.goal.title,
        roadmap: linked.task.roadmap.title,
        task: linked.task.title,
      },
    });
  }

  return {
    items: [...items.values()].sort((a, b) => {
      const rank = { High: 3, Medium: 2, Low: 1 };
      return rank[b.priority] - rank[a.priority] || Date.parse(a.dueAt) - Date.parse(b.dueAt);
    }),
  };
}

export async function listRevisionCompleted(userId: string) {
  const sessions = await prisma.aIRevisionSession.findMany({
    where: { userId, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
    take: 50,
    include: {
      subtask: {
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
      },
    },
  });

  return {
    items: sessions.map((session): RevisionItem => ({
      id: `completed:${session.id}`,
      sessionId: session.id,
      subtaskId: session.subtaskId,
      topic: session.subtask.title,
      priority: "Low",
      confidence: 100,
      retentionStatus: "completed",
      dueAt: fmtDate(session.completedAt ?? session.updatedAt),
      dueLabel: "Completed",
      reason: session.summary ?? "Revision session completed.",
      source: "completed",
      completedAt: session.completedAt ? fmtDate(session.completedAt) : null,
      path: {
        goal: session.subtask.task.roadmap.goal.title,
        roadmap: session.subtask.task.roadmap.title,
        task: session.subtask.task.title,
      },
    })),
  };
}

export async function listAllRevisionItems(userId: string) {
  const [due, completed] = await Promise.all([
    listRevisionDue(userId),
    listRevisionCompleted(userId),
  ]);
  return { items: [...due.items, ...completed.items] };
}

export async function startRevisionFromHub(
  userId: string,
  input: { subtaskId: string; mode?: RevisionMode },
) {
  return startRevisionSession(userId, {
    subtaskId: input.subtaskId,
    mode: input.mode ?? "guided_revision",
  });
}

export async function completeRevisionSession(userId: string, sessionId: string) {
  const session = await prisma.aIRevisionSession.findFirst({
    where: { id: sessionId, userId },
    select: { id: true, subtaskId: true, subtask: { select: { taskId: true, title: true } } },
  });

  if (!session) throw new Error("Revision session not found");

  const completed = await prisma.$transaction(async (tx) => {
    const completed = await tx.aIRevisionSession.update({
      where: { id: sessionId },
      data: { completedAt: new Date() },
    });

    await tx.subtask.update({
      where: { id: session.subtaskId },
      data: { status: "learning" },
    });

    await tx.masteryRecord.upsert({
      where: { userId_subtaskId: { userId, subtaskId: session.subtaskId } },
      create: {
        userId,
        subtaskId: session.subtaskId,
        confidenceScore: 55,
        retentionScore: 45,
        understandingScore: 55,
        evidenceCount: 1,
      },
      update: {
        confidenceScore: { increment: 5 },
        understandingScore: { increment: 5 },
        evidenceCount: { increment: 1 },
        nextVerificationAt: new Date(Date.now() + 3 * 86_400_000),
      },
    });

    await tx.masteryEvidence.create({
      data: {
        userId,
        subtaskId: session.subtaskId,
        type: "REVISION_EVIDENCE",
        evidence: `Guided revision completed for "${session.subtask.title}".`,
        confidenceContribution: 5,
      },
    });

    await recalculateFromTask(tx, session.subtask.taskId);

    return completed;
  });

  recalculateAchievements(userId).catch((error) =>
    logger.warn("Achievement recalculation after revision completion failed", { error }),
  );

  return completed;
}
