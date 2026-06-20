import { z } from "zod";

export const createStudyBlockSchema = z.object({
  taskId: z.string().min(1).optional().nullable(),
  title: z.string().trim().min(2).max(160),
  scheduledDate: z.string().datetime(),
  startMinutes: z.number().int().min(0).max(1439),
  durationMinutes: z.number().int().min(15).max(240).default(60),
});

export const updateStudyBlockSchema = createStudyBlockSchema.partial().extend({
  status: z.enum(["planned", "completed", "skipped"]).optional(),
});

export const createMilestoneSchema = z.object({
  goalId: z.string().min(1).optional().nullable(),
  title: z.string().trim().min(2).max(160),
  type: z.enum(["milestone", "exam", "deadline"]).default("milestone"),
  dueDate: z.string().datetime(),
  examMode: z.boolean().default(false),
});
