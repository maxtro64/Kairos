import { NextResponse } from "next/server";

import { setNotificationRead } from "@/features/notifications/service";
import { notificationUpdateSchema } from "@/features/notifications/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ notificationId: string }> },
) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { notificationId } = await params;
    const payload = notificationUpdateSchema.parse(await request.json());
    const notification = await setNotificationRead(userId, notificationId, payload.read);
    return NextResponse.json({ notification });
  } catch (error) {
    return apiError(error);
  }
}
