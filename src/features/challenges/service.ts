import type { ChallengeType } from "@/generated/prisma/client";

import { buildRevisionContext } from "@/features/ai/context-builder";
import { aiModels } from "@/features/ai/gemini";
import { evaluateAIChallenge, generateAIChallenge } from "@/features/challenges/ai";
import type { ChallengeRubricItem } from "@/features/challenges/rubric-engine";
import { recalculateAchievements } from "@/features/achievements/badge-engine";
import { progressForBelt, statusForBelt } from "@/features/mastery/belt-policy";
import { evaluateMasteryProgress } from "@/features/mastery/mastery-engine";
import { recalculateFromTask } from "@/features/roadmap/service";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

function conceptTagFromWeakArea(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

async function getOrCreateMastery(userId: string, subtaskId: string) {
  return prisma.masteryRecord.upsert({
    where: { userId_subtaskId: { userId, subtaskId } },
    update: {},
    create: { userId, subtaskId, belt: "white" },
  });
}

export async function listChallengeArena(userId: string) {
  const [subtasks, challenges, masteryRecords] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { updatedAt: "desc" },
      take: 80,
      select: {
        id: true,
        title: true,
        status: true,
        progress: true,
        task: {
          select: {
            title: true,
            roadmap: { select: { title: true, goal: { select: { title: true } } } },
          },
        },
      },
    }),
    prisma.challenge.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { subtask: { select: { title: true } } },
    }),
    prisma.masteryRecord.findMany({ where: { userId } }),
  ]);

  return {
    subtasks: subtasks.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      status: subtask.status,
      progress: subtask.progress,
      taskTitle: subtask.task.title,
      roadmapTitle: subtask.task.roadmap.title,
      goalTitle: subtask.task.roadmap.goal.title,
      belt:
        masteryRecords.find((record) => record.subtaskId === subtask.id)?.belt ?? "white",
    })),
    challenges,
  };
}

export async function generateChallenge(
  userId: string,
  data: { subtaskId: string; type: ChallengeType },
) {
  const context = await buildRevisionContext(userId, data.subtaskId);
  const mastery = await getOrCreateMastery(userId, data.subtaskId);
  const generated = await generateAIChallenge(context, data.type);

  return prisma.challenge.create({
    data: {
      userId,
      subtaskId: data.subtaskId,
      type: data.type,
      title: generated.title,
      difficulty: generated.difficulty,
      concepts: generated.concepts,
      prompt: generated.prompt,
      expectedEvidence: generated.expectedEvidence,
      rubric: generated.rubric ?? undefined,
      antiCheatSignals: generated.antiCheatSignals,
      idealAnswerOutline: generated.idealAnswerOutline,
      minimumPassingScore: generated.minimumPassingScore,
      sourceContext: context,
      beltBefore: mastery.belt,
      beltAfter: mastery.belt,
      model: aiModels.flash,
    },
    include: { subtask: { select: { title: true } } },
  });
}

export async function submitChallenge(
  userId: string,
  challengeId: string,
  answer: string,
) {
  const challenge = await prisma.challenge.findFirst({
    where: { id: challengeId, userId },
    include: { _count: { select: { attempts: true } } },
  });

  if (!challenge) throw new Error("Challenge not found");

  const context = await buildRevisionContext(userId, challenge.subtaskId);
  const result = await evaluateAIChallenge({
    context,
    challengePrompt: challenge.prompt,
    expectedEvidence: challenge.expectedEvidence,
    rubric:
      ((challenge.rubric ?? []) as ChallengeRubricItem[]).length > 0
        ? ((challenge.rubric ?? []) as ChallengeRubricItem[])
        : challenge.expectedEvidence.map((evidence) => ({
            criterion: evidence,
            required: true,
            points: Math.round(100 / challenge.expectedEvidence.length),
            evidenceExpected: evidence,
          })),
    minimumPassingScore: challenge.minimumPassingScore,
    answer,
    type: challenge.type,
  });
  const mastery = await getOrCreateMastery(userId, challenge.subtaskId);
  const masteryProgress = evaluateMasteryProgress({
    record: mastery,
    challengeType: challenge.type,
    challengeCreatedAt: challenge.createdAt,
    expectedEvidence: challenge.expectedEvidence,
    evaluation: {
      score: result.score,
      passed: result.passed,
      confidenceScore: result.confidenceScore,
      failedAreas: result.failedAreas,
      evidenceGenerated: result.evidenceGenerated,
      weakConcepts: result.weakConcepts,
      failedAttempts: challenge._count.attempts,
    },
  });
  const beltAfter = masteryProgress.reliablePass ? masteryProgress.belt : mastery.belt;
  const retryAllowedAt = new Date(Date.now() + result.retryAfterMinutes * 60_000);

  const updatedChallenge = await prisma.$transaction(async (tx) => {
    const updated = await tx.challenge.update({
      where: { id: challengeId },
      data: {
        status: masteryProgress.reliablePass ? "passed" : "failed",
        studentAnswer: answer,
        score: result.score,
        confidenceScore: masteryProgress.confidenceScore,
        passed: masteryProgress.reliablePass,
        feedback: result.feedback,
        evaluationReasoning: result.evaluationReasoning,
        evidenceGenerated: result.evidenceGenerated,
        weakConcepts: result.weakConcepts,
        failedAreas: result.failedAreas,
        revisionSuggestion: result.revisionSuggestion,
        retryAllowedAt: masteryProgress.reliablePass ? null : retryAllowedAt,
        beltAfter,
        submittedAt: new Date(),
      },
      include: { subtask: { select: { title: true } } },
    });

    await tx.challengeAttempt.create({
      data: {
        challengeId,
        userId,
        answer,
        score: result.score,
        confidenceScore: masteryProgress.confidenceScore,
        passed: masteryProgress.reliablePass,
        feedback: result.feedback,
        rubricResults: result.rubricResults,
        evaluationReasoning: result.evaluationReasoning,
        evidenceGenerated: result.evidenceGenerated,
        missingEvidence: result.missingEvidence,
        weakConcepts: result.weakConcepts,
        antiCheatFlags: result.antiCheatFlags,
        retryAllowedAt: masteryProgress.reliablePass ? null : retryAllowedAt,
      },
    });

    for (const weakConcept of result.weakConcepts) {
      const tag = conceptTagFromWeakArea(weakConcept);
      if (!tag) continue;

      const concept = await tx.concept.upsert({
        where: { userId_tag: { userId, tag } },
        update: { label: weakConcept },
        create: { userId, tag, label: weakConcept },
      });

      await tx.conceptMastery.upsert({
        where: { userId_conceptId: { userId, conceptId: concept.id } },
        update: {
          confidenceScore: Math.max(0, masteryProgress.confidenceScore - 15),
          understandingScore: Math.max(0, masteryProgress.understandingScore - 15),
          retentionScore: masteryProgress.retentionScore,
          lastEvidenceAt: new Date(),
          nextRevisionAt: retryAllowedAt,
        },
        create: {
          userId,
          conceptId: concept.id,
          confidenceScore: Math.max(0, masteryProgress.confidenceScore - 15),
          retentionScore: masteryProgress.retentionScore,
          understandingScore: Math.max(0, masteryProgress.understandingScore - 15),
          challengeSuccessRate: masteryProgress.reliablePass ? 100 : 0,
          lastEvidenceAt: new Date(),
          nextRevisionAt: retryAllowedAt,
        },
      });
    }

    if (masteryProgress.revisionNeed.needsRevision) {
      await tx.notification.upsert({
        where: {
          userId_dedupeKey: {
            userId,
            dedupeKey: `revision_need:${challenge.id}`,
          },
        },
        create: {
          userId,
          type:
            masteryProgress.revisionNeed.recommendedAction === "retention_check"
              ? "retention_check_ready"
              : "weak_area_resurfaced",
          title:
            masteryProgress.revisionNeed.recommendedAction === "retention_check"
              ? "Retention check ready"
              : "Revision needed before retry",
          body: masteryProgress.revisionNeed.reason,
          actionHref:
            masteryProgress.revisionNeed.recommendedAction === "retention_check"
              ? "/challenges"
              : "/revision",
          dedupeKey: `revision_need:${challenge.id}`,
          scheduledFor: masteryProgress.revisionNeed.dueAt,
        },
        update: {
          body: masteryProgress.revisionNeed.reason,
          scheduledFor: masteryProgress.revisionNeed.dueAt,
        },
      });
    }

    if (masteryProgress.reliablePass) {
      await tx.masteryRecord.update({
        where: { userId_subtaskId: { userId, subtaskId: challenge.subtaskId } },
        data: masteryProgress.updates,
      });
      if (masteryProgress.evidence.length > 0) {
        await tx.masteryEvidence.createMany({
          data: masteryProgress.evidence.map((item) => ({
            userId,
            subtaskId: challenge.subtaskId,
            challengeId,
            type: item.type,
            evidence: item.evidence,
            confidenceContribution: item.confidenceContribution,
          })),
        });
      }
      await tx.subtask.update({
        where: { id: challenge.subtaskId },
        data: { status: statusForBelt(beltAfter), progress: progressForBelt(beltAfter) },
      });
    } else {
      await tx.subtask.update({
        where: { id: challenge.subtaskId },
        data: { status: "needs_revision" },
      });
    }

    const subtask = await tx.subtask.findUnique({
      where: { id: challenge.subtaskId },
      select: { taskId: true },
    });
    if (subtask) {
      await recalculateFromTask(tx, subtask.taskId);
    }

    return updated;
  });

  recalculateAchievements(userId).catch((error) =>
    logger.warn("Achievement recalculation after challenge submission failed", { error }),
  );

  return updatedChallenge;
}
