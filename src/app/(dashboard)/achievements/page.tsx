import { AchievementsDashboard } from "@/features/achievements/achievements-dashboard";
import { getAchievements } from "@/features/achievements/badge-engine";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  let badges: Awaited<ReturnType<typeof getAchievements>> = [];

  try {
    const userId = await getOptionalCurrentUserId("Achievements page");
    badges = userId ? await getAchievements(userId) : [];
  } catch (error) {
    logger.error("Achievements page context failed; rendering empty achievement state", error);
  }

  return <AchievementsDashboard badges={serializeForClient(badges)} />;
}
