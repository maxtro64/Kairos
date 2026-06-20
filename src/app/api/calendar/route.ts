import { NextResponse } from "next/server";

import { createCalendarEvent, getCalendar } from "@/features/calendar/service";
import {
  createCalendarEventSchema,
  getCalendarQuerySchema,
} from "@/features/calendar/validation";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET(request: Request) {
  return withApiTiming("GET /api/calendar", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const url = new URL(request.url);
      const query = getCalendarQuerySchema.parse({
        month: url.searchParams.get("month") ?? undefined,
      });
      return NextResponse.json(await getCalendar(userId, query.month));
    } catch (error) {
      return apiError(error);
    }
  });
}

export async function POST(request: Request) {
  return withApiTiming("POST /api/calendar/event", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const payload = createCalendarEventSchema.parse(await request.json());
      const result = await createCalendarEvent(userId, {
        ...payload,
        date: new Date(payload.date),
      });
      return NextResponse.json(result, { status: 201 });
    } catch (error) {
      return apiError(error);
    }
  });
}
