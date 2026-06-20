import {
  generateCrossTopicRevision,
  suggestConceptTagsFromText,
} from "@/features/concepts/ai";
import { prisma } from "@/lib/prisma";

function labelFromTag(tag: string) {
  return tag
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

async function upsertConcept(userId: string, tag: string) {
  return prisma.concept.upsert({
    where: { userId_tag: { userId, tag } },
    update: {},
    create: { userId, tag, label: labelFromTag(tag) },
  });
}

async function linkConceptToHierarchy(conceptId: string, subtaskId: string) {
  const subtask = await prisma.subtask.findUnique({
    where: { id: subtaskId },
    select: { task: { select: { roadmapId: true } } },
  });
  if (!subtask) return;
  await prisma.conceptSubtask.upsert({
    where: { conceptId_subtaskId: { conceptId, subtaskId } },
    update: {},
    create: { conceptId, subtaskId },
  });
  await prisma.conceptRoadmap.upsert({
    where: { conceptId_roadmapId: { conceptId, roadmapId: subtask.task.roadmapId } },
    update: {},
    create: { conceptId, roadmapId: subtask.task.roadmapId },
  });
}

export async function tagNote(userId: string, noteId: string, tags: string[]) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { id: true, subtaskId: true },
  });
  if (!note) throw new Error("Note not found");

  return prisma.$transaction(async (tx) => {
    await tx.conceptNote.deleteMany({ where: { noteId } });
    for (const tag of tags) {
      const concept = await tx.concept.upsert({
        where: { userId_tag: { userId, tag } },
        update: {},
        create: { userId, tag, label: labelFromTag(tag) },
      });
      await tx.conceptNote.create({ data: { conceptId: concept.id, noteId } });
      await tx.conceptSubtask.upsert({
        where: {
          conceptId_subtaskId: { conceptId: concept.id, subtaskId: note.subtaskId },
        },
        update: {},
        create: { conceptId: concept.id, subtaskId: note.subtaskId },
      });
      const subtask = await tx.subtask.findUnique({
        where: { id: note.subtaskId },
        select: { task: { select: { roadmapId: true } } },
      });
      if (subtask) {
        await tx.conceptRoadmap.upsert({
          where: {
            conceptId_roadmapId: {
              conceptId: concept.id,
              roadmapId: subtask.task.roadmapId,
            },
          },
          update: {},
          create: { conceptId: concept.id, roadmapId: subtask.task.roadmapId },
        });
      }
    }
    return tx.concept.findMany({ where: { userId, tag: { in: tags } } });
  });
}

export async function tagSubtask(userId: string, subtaskId: string, tags: string[]) {
  const subtask = await prisma.subtask.findFirst({
    where: { id: subtaskId, task: { roadmap: { goal: { userId } } } },
    select: { id: true },
  });
  if (!subtask) throw new Error("Subtask not found");

  const concepts = [];
  for (const tag of tags) {
    const concept = await upsertConcept(userId, tag);
    await linkConceptToHierarchy(concept.id, subtaskId);
    concepts.push(concept);
  }
  return concepts;
}

export async function suggestTagsForNote(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { title: true, contentText: true },
  });
  if (!note) throw new Error("Note not found");
  return suggestConceptTagsFromText(note.title, note.contentText);
}

export async function getKnowledgeRadar(userId: string) {
  const concepts = await prisma.concept.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      notes: { include: { note: true } },
      subtasks: {
        include: {
          subtask: {
            include: {
              focusSessions: true,
              challenges: true,
              task: { include: { roadmap: { include: { goal: true } } } },
            },
          },
        },
      },
      roadmaps: { include: { roadmap: { include: { goal: true } } } },
    },
  });

  return concepts.map((concept) => {
    const subtasks = concept.subtasks.map((link) => link.subtask);
    const sessions = subtasks.flatMap((subtask) => subtask.focusSessions);
    const challenges = subtasks.flatMap((subtask) => subtask.challenges);
    const weak = subtasks.filter(
      (subtask) => subtask.progress < 60 || subtask.status === "needs_revision",
    );
    const flagged = subtasks.filter(
      (subtask) => subtask.status === "flagged" || subtask.status === "needs_revision",
    );
    const latestSession = sessions.sort(
      (a, b) => b.startedAt.getTime() - a.startedAt.getTime(),
    )[0];
    const revisionDue =
      flagged.length > 0 ||
      !latestSession ||
      Date.now() - latestSession.startedAt.getTime() > 3 * 24 * 60 * 60 * 1000;

    return {
      id: concept.id,
      tag: concept.tag,
      label: concept.label,
      noteCount: concept.notes.length,
      sessionCount: sessions.length,
      challengeCount: challenges.length,
      roadmapCount: concept.roadmaps.length,
      connectedConceptCount: Math.max(0, concept.roadmaps.length - 1),
      weakCount: weak.length,
      flaggedCount: flagged.length,
      revisionDue,
      roadmaps: concept.roadmaps.map((link) => ({
        id: link.roadmap.id,
        title: link.roadmap.title,
        goal: link.roadmap.goal.title,
      })),
    };
  });
}

export async function getConceptDetail(userId: string, conceptId: string) {
  const concept = await prisma.concept.findFirst({
    where: { id: conceptId, userId },
    include: {
      notes: { include: { note: true } },
      subtasks: {
        include: {
          subtask: {
            include: {
              focusSessions: true,
              challenges: true,
              task: { include: { roadmap: { include: { goal: true } } } },
            },
          },
        },
      },
      roadmaps: { include: { roadmap: { include: { goal: true } } } },
    },
  });
  if (!concept) throw new Error("Concept not found");
  return concept;
}

export async function createCrossTopicRevision(userId: string, conceptId: string) {
  const concept = await getConceptDetail(userId, conceptId);
  return generateCrossTopicRevision({
    tag: concept.tag,
    label: concept.label,
    notes: concept.notes.map(
      (link) => `${link.note.title}: ${link.note.contentText.slice(0, 700)}`,
    ),
    sessions: concept.subtasks.flatMap((link) =>
      link.subtask.focusSessions.map((session) => session.quickNote ?? "session"),
    ),
    challenges: concept.subtasks.flatMap((link) =>
      link.subtask.challenges.map((challenge) => challenge.feedback ?? challenge.prompt),
    ),
    roadmaps: concept.roadmaps.map(
      (link) => `${link.roadmap.goal.title} / ${link.roadmap.title}`,
    ),
  });
}
