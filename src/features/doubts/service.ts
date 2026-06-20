import type { ChallengeType, DoubtStatus } from "@/generated/prisma/client";

import { generateChallenge } from "@/features/challenges/service";
import { aiModels } from "@/features/ai/gemini";
import { prisma } from "@/lib/prisma";

type CreateDoubtInput = {
  title: string;
  description: string;
  subtaskId: string;
  focusSessionId?: string | null;
  conceptTags?: string[];
};

function normalizeTags(tags: string[] = []) {
  return [
    ...new Set(
      tags
        .map((tag) =>
          tag
            .trim()
            .replace(/^#/, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 48),
        )
        .filter(Boolean),
    ),
  ].slice(0, 12);
}

const doubtInclude = {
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
  focusSession: { select: { id: true, startedAt: true, status: true } },
} as const;

async function assertSubtaskAccess(userId: string, subtaskId: string) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: subtaskId, task: { roadmap: { goal: { userId, archived: false } } } },
    select: { id: true },
  });

  if (!subtask) throw new Error("Subtask not found");
}

async function assertSessionAccess(
  userId: string,
  focusSessionId: string | null | undefined,
  subtaskId: string,
) {
  if (!focusSessionId) return null;

  const session = await prisma.focusSession.findFirst({
    where: { id: focusSessionId, userId, subtaskId },
    select: { id: true },
  });

  if (!session) throw new Error("Focus session not found");
  return session.id;
}

export async function listDoubts(
  userId: string,
  options: { status?: DoubtStatus | "all"; take?: number; skip?: number } = {},
) {
  const take = Math.min(Math.max(options.take ?? 40, 1), 80);
  const skip = Math.max(options.skip ?? 0, 0);
  const where = {
    userId,
    ...(options.status && options.status !== "all" ? { status: options.status } : {}),
  };

  const [doubts, counts] = await Promise.all([
    prisma.doubt.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take,
      include: doubtInclude,
    }),
    prisma.doubt.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  return {
    doubts,
    counts: {
      all: counts.reduce((sum, item) => sum + item._count._all, 0),
      open: counts.find((item) => item.status === "open")?._count._all ?? 0,
      resolved: counts.find((item) => item.status === "resolved")?._count._all ?? 0,
      archived: counts.find((item) => item.status === "archived")?._count._all ?? 0,
    },
  };
}

export async function createDoubt(userId: string, input: CreateDoubtInput) {
  await assertSubtaskAccess(userId, input.subtaskId);
  const focusSessionId = await assertSessionAccess(
    userId,
    input.focusSessionId,
    input.subtaskId,
  );

  return prisma.$transaction(async (tx) => {
    const doubt = await tx.doubt.create({
      data: {
        userId,
        subtaskId: input.subtaskId,
        focusSessionId,
        title: input.title.trim(),
        description: input.description.trim(),
        conceptTags: normalizeTags(input.conceptTags),
      },
      include: doubtInclude,
    });

    await tx.subtask.update({
      where: { id: input.subtaskId },
      data: { status: "flagged" },
    });

    if (focusSessionId) {
      await tx.focusSession.update({
        where: { id: focusSessionId },
        data: { confusionFlag: true, quickNote: input.description.trim(), lastSavedAt: new Date() },
      });
    }

    return doubt;
  });
}

export async function createDoubtFromFocusSession(
  userId: string,
  sessionId: string,
  input: { doubt: string },
) {
  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId },
    include: { subtask: { select: { id: true, title: true } } },
  });

  if (!session) throw new Error("Session not found");

  return createDoubt(userId, {
    subtaskId: session.subtaskId,
    focusSessionId: session.id,
    title: `Doubt: ${session.subtask.title}`,
    description: input.doubt,
    conceptTags: [session.subtask.title],
  });
}

export async function updateDoubt(
  userId: string,
  doubtId: string,
  input: { title?: string; description?: string; status?: DoubtStatus; conceptTags?: string[] },
) {
  const doubt = await prisma.doubt.findFirst({ where: { id: doubtId, userId }, select: { id: true } });
  if (!doubt) throw new Error("Doubt not found");

  return prisma.doubt.update({
    where: { id: doubtId },
    data: {
      ...(input.title ? { title: input.title.trim() } : {}),
      ...(input.description ? { description: input.description.trim() } : {}),
      ...(input.conceptTags ? { conceptTags: normalizeTags(input.conceptTags) } : {}),
      ...(input.status
        ? {
            status: input.status,
            resolvedAt: input.status === "resolved" ? new Date() : null,
          }
        : {}),
    },
    include: doubtInclude,
  });
}

export async function resolveDoubt(userId: string, doubtId: string) {
  return updateDoubt(userId, doubtId, { status: "resolved" });
}

export async function sendDoubtToRevision(userId: string, doubtId: string) {
  const doubt = await prisma.doubt.findFirst({
    where: { id: doubtId, userId },
    include: doubtInclude,
  });

  if (!doubt) throw new Error("Doubt not found");

  const revisionSession = await prisma.aIRevisionSession.create({
    data: {
      userId,
      subtaskId: doubt.subtaskId,
      mode: "guided_revision",
      model: aiModels.flash,
      conceptTags: doubt.conceptTags,
      summary: `Revision created from doubt: ${doubt.title}`,
      messages: {
        create: [
          {
            role: "user",
            content: `I have a doubt: ${doubt.title}\n\n${doubt.description}`,
          },
          {
            role: "assistant",
            content:
              "I added this doubt to guided revision. Start by explaining what feels confusing, then answer the recall check.",
            recallQuestion: `Explain ${doubt.title} in your own words and give one example.`,
          },
        ],
      },
    },
  });

  const updated = await prisma.doubt.update({
    where: { id: doubt.id },
    data: {
      revisionSessionId: revisionSession.id,
      sentToRevisionAt: new Date(),
    },
    include: doubtInclude,
  });

  return { doubt: updated, revisionSession };
}

export async function generateChallengeFromDoubt(
  userId: string,
  doubtId: string,
  type: ChallengeType = "understanding",
) {
  const doubt = await prisma.doubt.findFirst({
    where: { id: doubtId, userId },
    select: { id: true, subtaskId: true },
  });

  if (!doubt) throw new Error("Doubt not found");

  const challenge = await generateChallenge(userId, { subtaskId: doubt.subtaskId, type });
  const updated = await prisma.doubt.update({
    where: { id: doubt.id },
    data: {
      generatedChallengeId: challenge.id,
      challengeGeneratedAt: new Date(),
    },
    include: doubtInclude,
  });

  return { doubt: updated, challenge };
}
