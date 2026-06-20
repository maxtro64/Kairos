import { z } from "zod";

export const doubtStatusSchema = z.enum(["open", "resolved", "archived"]);

export const listDoubtsSchema = z.object({
  status: z.union([doubtStatusSchema, z.literal("all")]).default("all"),
  take: z.coerce.number().int().min(1).max(80).default(40),
  skip: z.coerce.number().int().min(0).default(0),
});

export const createDoubtSchema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(4000),
  subtaskId: z.string().min(1),
  focusSessionId: z.string().min(1).optional().nullable(),
  conceptTags: z.array(z.string().trim().min(1).max(48)).max(12).default([]),
});

export const updateDoubtSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  description: z.string().trim().min(1).max(4000).optional(),
  status: doubtStatusSchema.optional(),
  conceptTags: z.array(z.string().trim().min(1).max(48)).max(12).optional(),
});

export const generateDoubtChallengeSchema = z.object({
  type: z
    .enum([
      "recall",
      "understanding",
      "application",
      "cross_subject_connection",
      "feynman_explanation",
      "retention",
    ])
    .default("understanding"),
});
