import { z } from "zod";

export const startRevisionHubSchema = z.object({
  subtaskId: z.string().min(1),
  mode: z.enum(["quick_refresh", "guided_revision", "deep_dive"]).default("guided_revision"),
});

export const completeRevisionSchema = z.object({
  sessionId: z.string().min(1),
});
