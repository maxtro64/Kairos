import { z } from "zod";

export const learningStatusSchema = z.enum([
  "not_started",
  "learning",
  "needs_revision",
  "challenged",
  "mastered",
  "flagged",
]);

export const goalCreateSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(500).optional().nullable(),
  subjects: z.array(z.string().trim().min(1).max(60)).max(12).default([]),
  currentLevel: z.string().trim().max(80).optional().nullable(),
  dailyStudyTarget: z.number().int().min(1).max(16).optional().nullable(),
  deadline: z.string().datetime().optional().nullable(),
});

export const goalUpdateSchema = goalCreateSchema.partial().extend({
  status: learningStatusSchema.optional(),
  archived: z.boolean().optional(),
});

export const nodeCreateSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(500).optional().nullable(),
});

export const nodeUpdateSchema = nodeCreateSchema.partial().extend({
  status: learningStatusSchema.optional(),
  order: z.number().int().min(0).optional(),
});
