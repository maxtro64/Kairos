import { z } from "zod";

export const reportRangeSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
  semesterStart: z.string().datetime().optional(),
});
