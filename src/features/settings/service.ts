import type { SettingsPatch } from "@/features/settings/validation";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const defaultSettings = {
  theme: "dark" as const,
  learningMode: "ai_mentor" as const,
  aiProvider: "auto" as const,
  notificationsEnabled: true,
  emailNotificationsEnabled: false,
  revisionRemindersEnabled: true,
  challengeRemindersEnabled: true,
  weeklyReportsEnabled: true,
  profilePublic: false,
  activityVisible: false,
  dataSharingEnabled: false,
  securityEmailsEnabled: true,
  autoLogoutMinutes: 120,
};

async function ensureUserSettings(userId: string) {
  return prisma.userSettings.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function getSettings(userId: string) {
  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        profile: {
          select: {
            mainLearningGoal: true,
            currentLevel: true,
            dailyStudyTarget: true,
            subjects: true,
            deadline: true,
            onboardingCompleted: true,
          },
        },
      },
    }),
    ensureUserSettings(userId),
  ]);

  return {
    profile: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      image: user?.image ?? null,
      mainLearningGoal: user?.profile?.mainLearningGoal ?? "",
      currentLevel: user?.profile?.currentLevel ?? "",
      dailyStudyTarget: user?.profile?.dailyStudyTarget ?? 1,
      subjects: user?.profile?.subjects ?? [],
      onboardingCompleted: user?.profile?.onboardingCompleted ?? false,
      joinedAt: user?.createdAt ?? new Date(),
      role: user?.role ?? "STUDENT",
    },
    theme: settings.theme ?? defaultSettings.theme,
    learningMode: settings.learningMode ?? defaultSettings.learningMode,
    aiProvider: settings.aiProvider ?? defaultSettings.aiProvider,
    notifications: {
      notificationsEnabled: settings.notificationsEnabled,
      emailNotificationsEnabled: settings.emailNotificationsEnabled,
      revisionRemindersEnabled: settings.revisionRemindersEnabled,
      challengeRemindersEnabled: settings.challengeRemindersEnabled,
      weeklyReportsEnabled: settings.weeklyReportsEnabled,
    },
    privacy: {
      profilePublic: settings.profilePublic,
      activityVisible: settings.activityVisible,
      dataSharingEnabled: settings.dataSharingEnabled,
    },
    security: {
      securityEmailsEnabled: settings.securityEmailsEnabled,
      autoLogoutMinutes: settings.autoLogoutMinutes,
    },
    account: {
      accountDeletionRequestedAt: settings.accountDeletionRequestedAt,
    },
    updatedAt: settings.updatedAt,
  };
}

export async function updateSettings(userId: string, patch: SettingsPatch) {
  await ensureUserSettings(userId);

  const operations: Prisma.PrismaPromise<unknown>[] = [];
  const settingsData = {
    theme: patch.theme,
    learningMode: patch.learningMode,
    aiProvider: patch.aiProvider,
    ...patch.notifications,
    ...patch.privacy,
    ...patch.security,
  };

  if (patch.profile?.name !== undefined) {
    operations.push(
      prisma.user.update({
        where: { id: userId },
        data: { name: patch.profile.name },
      }),
    );
  }

  if (patch.profile) {
    operations.push(
      prisma.profile.upsert({
        where: { userId },
        create: {
          userId,
          onboardingCompleted: true,
          mainLearningGoal: patch.profile.mainLearningGoal ?? null,
          currentLevel: patch.profile.currentLevel ?? null,
          dailyStudyTarget: patch.profile.dailyStudyTarget ?? null,
          subjects: patch.profile.subjects ?? [],
        },
        update: {
          mainLearningGoal: patch.profile.mainLearningGoal,
          currentLevel: patch.profile.currentLevel,
          dailyStudyTarget: patch.profile.dailyStudyTarget,
          subjects: patch.profile.subjects,
        },
      }),
    );
  }

  operations.push(
    prisma.userSettings.update({
      where: { userId },
      data: settingsData,
    }),
  );

  await prisma.$transaction(operations);

  return getSettings(userId);
}

export async function getLearningMode(userId: string) {
  const settings = await prisma.userSettings.findUnique({
    where: { userId },
    select: { learningMode: true },
  });
  return settings?.learningMode ?? defaultSettings.learningMode;
}

export type SettingsView = Awaited<ReturnType<typeof getSettings>>;
