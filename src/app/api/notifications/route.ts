import { NextResponse } from "next/server";

import {
  getNotificationCenter,
  markAllNotificationsRead,
} from "@/features/notifications/service";
import { apiError, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await getNotificationCenter(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await markAllNotificationsRead(userId));
  } catch (error) {
    return apiError(error);
  }
}
