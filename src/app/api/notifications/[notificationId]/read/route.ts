import { NextResponse } from "next/server";

import { setNotificationRead } from "@/features/notifications/service";
import { notificationUpdateSchema } from "@/features/notifications/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ notificationId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { notificationId } = await params;
    const body = await request.json().catch(() => ({ read: true }));
    const payload = notificationUpdateSchema.parse(body);
    const notification = await setNotificationRead(userId, notificationId, payload.read);
    return NextResponse.json({ notification });
  } catch (error) {
    return apiError(error);
  }
}
