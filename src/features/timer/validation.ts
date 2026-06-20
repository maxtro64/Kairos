import { z } from "zod";

export const startFocusSessionSchema = z.object({
  subtaskId: z.string().min(1),
  quickNote: z.string().trim().max(1000).optional().nullable(),
});

export const updateFocusSessionSchema = z.object({
  action: z.enum(["pause", "resume", "autosave", "end"]),
  quickNote: z.string().trim().max(1000).optional().nullable(),
  qualityRating: z.number().int().min(1).max(5).optional().nullable(),
  confusionFlag: z.boolean().optional(),
});
