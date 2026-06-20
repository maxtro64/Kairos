import { z } from "zod";

export const userLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export type UserLevel = z.infer<typeof userLevelSchema>;

export const chatModeSchema = z.enum(["quick", "guided", "deep"]);
export type ChatMode = z.infer<typeof chatModeSchema>;

export const manualModelSchema = z.enum([
  "auto",
  "qwen",
  "deepseek",
  "kimi",
  "gemini",
  "ollama",
  "openrouter",
]);

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(8000),
  subject: z.string().trim().max(80).optional(),
  taskType: z.string().trim().max(80).optional(),
  context: z.string().max(30_000).optional(),
  notes: z.string().max(30_000).optional(),
  userLevel: userLevelSchema.default("beginner"),
  mode: chatModeSchema.default("quick"),
  modelOverride: manualModelSchema.default("auto"),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type ChatResponse = {
  answer: string;
  modelUsed: string;
  provider: string;
  subjectDetected: string;
  taskTypeDetected: string;
  fallbackUsed: boolean;
};
