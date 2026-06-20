import { NextResponse } from "next/server";

import { getJournalDashboard, upsertDailyJournal } from "@/features/journal/service";
import { dailyJournalSchema } from "@/features/journal/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await getJournalDashboard(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = dailyJournalSchema.parse(await request.json());
    const entry = await upsertDailyJournal(userId, {
      ...payload,
      entryDate: new Date(payload.entryDate),
    });
    return NextResponse.json({ entry });
  } catch (error) {
    return apiError(error);
  }
}
