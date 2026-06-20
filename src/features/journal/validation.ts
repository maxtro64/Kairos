import { z } from "zod";

export const dailyJournalSchema = z.object({
  entryDate: z.string().datetime(),
  moodBefore: z.number().int().min(1).max(5).optional().nullable(),
  moodAfter: z.number().int().min(1).max(5).optional().nullable(),
  problem: z.string().trim().max(1600).optional().nullable(),
  solution: z.string().trim().max(1600).optional().nullable(),
  reflection: z.string().trim().max(2600).optional().nullable(),
});

export const weeklyInsightSchema = z.object({
  weekStart: z.string().datetime().optional(),
});

export const aiWeeklyInsightSchema = z.object({
  summary: z.string().trim().min(1).max(700),
  avoidedSubjects: z.array(z.string().trim().min(1).max(80)).max(5),
  bestFocusHours: z.array(z.string().trim().min(1).max(80)).max(5),
  lowQualitySessions: z.array(z.string().trim().min(1).max(140)).max(5),
  strongestImprovementArea: z.string().trim().min(1).max(180),
  repeatedlyFlaggedConcept: z.string().trim().min(1).max(180),
  weeklyWins: z.array(z.string().trim().min(1).max(140)).max(6),
  nextAction: z.string().trim().min(1).max(180),
});
