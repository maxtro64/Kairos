import { z } from "zod";

export const understandingRatingSchema = z.object({
  subtaskId: z.string().min(1),
  before: z.number().int().min(1).max(10),
  after: z.number().int().min(1).max(10),
});
