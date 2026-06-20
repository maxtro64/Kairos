import { z } from "zod";

export const settingsPatchSchema = z.object({
  profile: z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      mainLearningGoal: z.string().trim().max(300).optional().nullable(),
      currentLevel: z.string().trim().max(80).optional().nullable(),
      dailyStudyTarget: z.number().int().min(0).max(16).optional().nullable(),
      subjects: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    })
    .optional(),
  theme: z.enum(["dark", "light", "system"]).optional(),
  learningMode: z.enum(["ai_mentor", "hybrid", "self_directed"]).optional(),
  aiProvider: z.enum(["auto", "qwen", "deepseek", "kimi", "gemini", "ollama"]).optional(),
  notifications: z
    .object({
      notificationsEnabled: z.boolean().optional(),
      emailNotificationsEnabled: z.boolean().optional(),
      revisionRemindersEnabled: z.boolean().optional(),
      challengeRemindersEnabled: z.boolean().optional(),
      weeklyReportsEnabled: z.boolean().optional(),
    })
    .optional(),
  privacy: z
    .object({
      profilePublic: z.boolean().optional(),
      activityVisible: z.boolean().optional(),
      dataSharingEnabled: z.boolean().optional(),
    })
    .optional(),
  security: z
    .object({
      securityEmailsEnabled: z.boolean().optional(),
      autoLogoutMinutes: z.number().int().min(15).max(1440).optional(),
    })
    .optional(),
});

export type SettingsPatch = z.infer<typeof settingsPatchSchema>;
