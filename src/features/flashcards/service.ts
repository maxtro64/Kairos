import type { FlashcardDifficulty } from "@/generated/prisma/client";

import { generateFlashcardsFromNote } from "@/features/flashcards/ai";
import { prisma } from "@/lib/prisma";

const intervals = [1, 3, 7, 14, 30];

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function nextIntervalIndex(current: number, difficulty: FlashcardDifficulty) {
  if (difficulty === "forgot") return 0;
  if (difficulty === "hard") return Math.max(0, current);
  if (difficulty === "medium") return Math.min(intervals.length - 1, current + 1);
  return Math.min(intervals.length - 1, current + 2);
}

async function touchMasteryFromReview(
  userId: string,
  subtaskId: string,
  difficulty: FlashcardDifficulty,
) {
  const mastery = await prisma.masteryRecord.upsert({
    where: { userId_subtaskId: { userId, subtaskId } },
    update: {},
    create: { userId, subtaskId, belt: "white" },
  });

  if (difficulty === "forgot") {
    await prisma.subtask.update({
      where: { id: subtaskId },
      data: { status: "needs_revision" },
    });
    return mastery;
  }

  if (difficulty === "easy" || difficulty === "medium") {
    await prisma.masteryRecord.update({
      where: { userId_subtaskId: { userId, subtaskId } },
      data: {
        recallPassed: true,
        belt:
          mastery.belt === "white" || mastery.belt === "yellow" ? "orange" : mastery.belt,
      },
    });
    await prisma.subtask.update({
      where: { id: subtaskId },
      data: {
        status: "learning",
        progress: { increment: difficulty === "easy" ? 8 : 4 },
      },
    });
  }

  return mastery;
}

export async function listFlashcardContext(userId: string) {
  const [notes, dueCards, recentCards] = await Promise.all([
    prisma.note.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 40,
      select: {
        id: true,
        title: true,
        subtask: { select: { title: true } },
        conceptLinks: { include: { concept: true } },
      },
    }),
    prisma.flashcard.findMany({
      where: { userId, nextReviewAt: { lte: new Date() } },
      orderBy: { nextReviewAt: "asc" },
      take: 30,
      include: {
        subtask: { select: { title: true } },
        concept: { select: { tag: true, label: true } },
      },
    }),
    prisma.flashcard.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        subtask: { select: { title: true } },
        concept: { select: { tag: true, label: true } },
      },
    }),
  ]);

  return { notes, dueCards, recentCards };
}

export async function generateFlashcards(
  userId: string,
  noteId: string,
  conceptId?: string | null,
) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    include: {
      conceptLinks: { include: { concept: true } },
    },
  });
  if (!note) throw new Error("Note not found");

  const tags = note.conceptLinks.map((link) => link.concept.tag);
  const generated = await generateFlashcardsFromNote({
    noteTitle: note.title,
    noteText: note.contentText,
    conceptTags: tags,
  });

  const concepts = await prisma.concept.findMany({
    where: { userId, tag: { in: generated.cards.map((card) => card.conceptTag ?? "") } },
  });

  return prisma.flashcard.createManyAndReturn({
    data: generated.cards.map((card) => ({
      userId,
      subtaskId: note.subtaskId,
      conceptId:
        conceptId ??
        concepts.find((concept) => concept.tag === card.conceptTag?.replace(/^#/, ""))
          ?.id ??
        null,
      front: card.front,
      back: card.back,
      explanation: card.explanation,
      createdFromNoteId: note.id,
      nextReviewAt: new Date(),
    })),
  });
}

export async function reviewFlashcard(
  userId: string,
  flashcardId: string,
  difficulty: FlashcardDifficulty,
) {
  const card = await prisma.flashcard.findFirst({
    where: { id: flashcardId, userId },
  });
  if (!card) throw new Error("Flashcard not found");

  const nextIndex = nextIntervalIndex(card.intervalIndex, difficulty);
  const nextReviewAt = addDays(intervals[nextIndex]);

  return prisma.$transaction(async (tx) => {
    await tx.flashcardReview.create({
      data: {
        flashcardId,
        userId,
        difficulty,
        previousIntervalIndex: card.intervalIndex,
        nextIntervalIndex: nextIndex,
      },
    });
    const updated = await tx.flashcard.update({
      where: { id: flashcardId },
      data: {
        intervalIndex: nextIndex,
        nextReviewAt,
        lastReviewedAt: new Date(),
        reviewCount: { increment: 1 },
        easeScore: {
          increment:
            difficulty === "easy"
              ? 2
              : difficulty === "medium"
                ? 1
                : difficulty === "hard"
                  ? 0
                  : -2,
        },
      },
      include: {
        subtask: { select: { title: true } },
        concept: { select: { tag: true, label: true } },
      },
    });
    await touchMasteryFromReview(userId, card.subtaskId, difficulty);
    return updated;
  });
}
