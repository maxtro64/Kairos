import { z } from "zod";

export const calendarEventTypeSchema = z.enum([
  "study_block",
  "milestone",
  "exam",
  "deadline",
]);

export const getCalendarQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

export const createCalendarEventSchema = z.object({
  type: calendarEventTypeSchema,
  title: z.string().trim().min(2).max(160),
  date: z.string().datetime(),
  taskId: z.string().min(1).optional().nullable(),
  goalId: z.string().min(1).optional().nullable(),
  startMinutes: z.number().int().min(0).max(1439).default(540),
  durationMinutes: z.number().int().min(15).max(360).default(60),
  examMode: z.boolean().default(false),
});

export const updateCalendarEventSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  date: z.string().datetime().optional(),
  taskId: z.string().min(1).optional().nullable(),
  goalId: z.string().min(1).optional().nullable(),
  startMinutes: z.number().int().min(0).max(1439).optional(),
  durationMinutes: z.number().int().min(15).max(360).optional(),
  status: z.enum(["planned", "completed", "skipped"]).optional(),
  examMode: z.boolean().optional(),
});

export type CalendarEventType = z.infer<typeof calendarEventTypeSchema>;
