import { NotificationCenter } from "@/features/notifications/notification-center";
import { getNotificationCenter } from "@/features/notifications/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  let data: Awaited<ReturnType<typeof getNotificationCenter>> = {
    notifications: [],
    unreadCount: 0,
  };

  try {
    const userId = await getOptionalCurrentUserId("Notifications page");
    data = userId ? await getNotificationCenter(userId) : data;
  } catch (error) {
    logger.error("Notifications page context failed; rendering empty notification state", error);
  }

  return <NotificationCenter data={serializeForClient(data)} />;
}
