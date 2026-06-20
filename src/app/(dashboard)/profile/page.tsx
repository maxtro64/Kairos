import { ProfileDashboard } from "@/features/profile/profile-dashboard";
import { getProfileSummary, type ProfileSummary } from "@/features/profile/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

const emptyProfile: ProfileSummary = {
  user: {
    id: "preview",
    name: "Kairos Learner",
    email: null,
    image: null,
    joinedAt: new Date(),
    mainLearningGoal: null,
    currentLevel: null,
    subjects: [],
  },
  stats: {
    rank: 0,
    xp: 0,
    focusMinutes: 0,
    challengesSolved: 0,
    challengeAttempts: 0,
    conceptsMastered: 0,
    accuracy: 0,
    streak: 0,
    badgesUnlocked: 0,
    revisionsCompleted: 0,
  },
  heatmap: Array.from({ length: 105 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (104 - index));
    return {
      date: date.toISOString().slice(0, 10),
      minutes: 0,
      challenges: 0,
      revisions: 0,
      events: 0,
      level: 0,
    };
  }),
  recentActivity: [],
  badges: [],
  conceptMastery: [],
  isEmpty: true,
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  let data: ProfileSummary = emptyProfile;

  try {
    const userId = await getOptionalCurrentUserId("Profile page");
    data = userId ? await getProfileSummary(userId) : emptyProfile;
  } catch (error) {
    logger.error("Profile page context failed; rendering empty profile state", error);
  }

  return <ProfileDashboard data={serializeForClient(data) as ProfileSummary} />;
}
