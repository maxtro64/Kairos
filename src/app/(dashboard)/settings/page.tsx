import { SettingsDashboard } from "@/features/settings/settings-dashboard";
import { getSettings, type SettingsView } from "@/features/settings/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

const emptySettings: SettingsView = {
  profile: {
    name: "Kairos Learner",
    email: "",
    image: null,
    mainLearningGoal: "",
    currentLevel: "",
    dailyStudyTarget: 1,
    subjects: [],
    onboardingCompleted: false,
    joinedAt: new Date(),
    role: "STUDENT",
  },
  theme: "dark",
  learningMode: "ai_mentor",
  aiProvider: "auto",
  notifications: {
    notificationsEnabled: true,
    emailNotificationsEnabled: false,
    revisionRemindersEnabled: true,
    challengeRemindersEnabled: true,
    weeklyReportsEnabled: true,
  },
  privacy: {
    profilePublic: false,
    activityVisible: false,
    dataSharingEnabled: false,
  },
  security: {
    securityEmailsEnabled: true,
    autoLogoutMinutes: 120,
  },
  account: {
    accountDeletionRequestedAt: null,
  },
  updatedAt: new Date(),
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let data: SettingsView = emptySettings;

  try {
    const userId = await getOptionalCurrentUserId("Settings page");
    data = userId ? await getSettings(userId) : emptySettings;
  } catch (error) {
    logger.error("Settings page context failed; rendering empty settings state", error);
  }

  return <SettingsDashboard data={serializeForClient(data) as SettingsView} />;
}
