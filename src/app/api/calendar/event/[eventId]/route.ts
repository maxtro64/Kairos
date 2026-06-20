import { NextResponse } from "next/server";

import {
  deleteCalendarEvent,
  updateCalendarEvent,
} from "@/features/calendar/service";
import { updateCalendarEventSchema } from "@/features/calendar/validation";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

type Params = { params: Promise<{ eventId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  return withApiTiming("PATCH /api/calendar/event/:id", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const { eventId } = await params;
      const payload = updateCalendarEventSchema.parse(await request.json());
      const event = await updateCalendarEvent(userId, decodeURIComponent(eventId), {
        ...payload,
        date: payload.date ? new Date(payload.date) : undefined,
      });
      return NextResponse.json({ event });
    } catch (error) {
      return apiError(error);
    }
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return withApiTiming("DELETE /api/calendar/event/:id", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const { eventId } = await params;
      return NextResponse.json(await deleteCalendarEvent(userId, decodeURIComponent(eventId)));
    } catch (error) {
      return apiError(error);
    }
  });
}
