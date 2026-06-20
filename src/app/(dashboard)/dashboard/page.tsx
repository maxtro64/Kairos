import { BeginnerDashboard } from "@/features/dashboard/beginner-dashboard";
import { getDashboardCommandCenter } from "@/features/dashboard/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

export default async function DashboardPage() {
  const userId = await getOptionalCurrentUserId("Dashboard page");

  let commandCenter: Awaited<ReturnType<typeof getDashboardCommandCenter>> | null = null;
  let failed = false;

  try {
    commandCenter = userId ? await getDashboardCommandCenter(userId) : null;
  } catch (error) {
    failed = true;
    logger.error("Dashboard command center failed", error);
  }

  return (
    <BeginnerDashboard
      commandCenter={serializeForClient(commandCenter)}
      failed={failed}
    />
  );
}
