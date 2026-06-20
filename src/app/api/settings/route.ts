import { NextResponse } from "next/server";

import { getSettings, updateSettings } from "@/features/settings/service";
import { settingsPatchSchema } from "@/features/settings/validation";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET() {
  return withApiTiming("GET /api/settings", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      return NextResponse.json(await getSettings(userId));
    } catch (error) {
      return apiError(error);
    }
  });
}

export async function PATCH(request: Request) {
  return withApiTiming("PATCH /api/settings", async () => {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      const payload = settingsPatchSchema.parse(await request.json());
      return NextResponse.json(await updateSettings(userId, payload));
    } catch (error) {
      return apiError(error);
    }
  });
}
