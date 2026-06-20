import { z } from "zod";

import { chatModeSchema, manualModelSchema, userLevelSchema } from "@/features/ai/chat-dto";

export const aiHelpActionSchema = z.enum([
  "ask",
  "explain_concept",
  "solve_doubt",
  "generate_example",
  "suggest_revision",
  "generate_challenge",
]);

export type AiHelpAction = z.infer<typeof aiHelpActionSchema>;

export const aiHelpRequestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  action: aiHelpActionSchema.default("ask"),
  subtaskId: z.string().trim().min(1).optional(),
  doubtId: z.string().trim().min(1).optional(),
  userLevel: userLevelSchema.default("beginner"),
  mode: chatModeSchema.default("guided"),
  modelOverride: manualModelSchema.default("auto"),
});

export type AiHelpRequest = z.infer<typeof aiHelpRequestSchema>;

export type AiHelpResponse = {
  answer: string;
  modelUsed: string;
  provider: string;
  fallbackUsed: boolean;
  selectedNode: {
    id: string;
    title: string;
    taskTitle: string;
    roadmapTitle: string;
    goalTitle: string;
  } | null;
  action: AiHelpAction;
  contextSummary: {
    notes: number;
    openDoubts: number;
    challenges: number;
    masteryStatus: string;
    weakAreas: string[];
  };
};
