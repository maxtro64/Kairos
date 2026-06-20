import { z } from "zod";

export const generateFlashcardsSchema = z.object({
  noteId: z.string().min(1),
  conceptId: z.string().optional().nullable(),
});

export const reviewFlashcardSchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "forgot"]),
});

export const aiFlashcardsSchema = z.object({
  cards: z
    .array(
      z.object({
        front: z.string().trim().min(1).max(300),
        back: z.string().trim().min(1).max(800),
        explanation: z.string().trim().max(600).optional().nullable(),
        conceptTag: z.string().trim().max(40).optional().nullable(),
      }),
    )
    .min(1)
    .max(8),
});
