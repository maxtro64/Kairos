import { z } from "zod";

export const revisionModeSchema = z.enum([
  "quick_refresh",
  "guided_revision",
  "deep_dive",
]);

export const startRevisionSchema = z.object({
  subtaskId: z.string().min(1),
  mode: revisionModeSchema,
});

export const sendRevisionMessageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const saveRevisionSummarySchema = z.object({
  summary: z.string().trim().min(1).max(4000),
});

export const aiRevisionResponseSchema = z.object({
  reply: z.string().trim().min(1),
  concept: z.string().trim().min(1).max(120),
  confidenceLevel: z.number().int().min(0).max(100),
  understandingLevel: z.number().int().min(0).max(100),
  keyConcepts: z.array(z.string().trim().min(1).max(140)).min(1).max(6).default(["Core concept"]),
  explanation: z.string().trim().min(1).max(1200),
  analogy: z.string().trim().min(1).max(800),
  commonMistake: z.string().trim().min(1).max(600),
  recallQuestion: z.string().trim().min(1),
  expectedAnswer: z.string().trim().min(1).max(800),
  practiceTask: z.string().trim().min(1).max(2000),
  practiceSet: z
    .object({
      mcq: z.object({
        question: z.string().trim().min(1).max(500),
        options: z.array(z.string().trim().min(1).max(180)).min(3).max(4),
        answer: z.string().trim().min(1).max(180),
        why: z.string().trim().min(1).max(400),
      }),
      shortAnswer: z.string().trim().min(1).max(500),
      explainToTeacher: z.string().trim().min(1).max(500),
      application: z.string().trim().min(1).max(500),
    })
    .optional(),
  challengeRecommendation: z.string().trim().min(1).max(500),
  revisionPriority: z.number().int().min(0).max(100),
  conceptTags: z.array(z.string().trim().min(1)).max(8).default([]),
  analogiesUsed: z.array(z.string().trim().min(1)).max(5).default([]),
  summaryDraft: z.string().trim().min(1).max(1200),
});
