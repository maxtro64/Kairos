import { NextResponse } from "next/server";

import { createStudyBlock } from "@/features/planning/service";
import { createStudyBlockSchema } from "@/features/planning/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = createStudyBlockSchema.parse(await request.json());
    const block = await createStudyBlock(userId, {
      ...payload,
      scheduledDate: new Date(payload.scheduledDate),
    });
    return NextResponse.json({ block }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
