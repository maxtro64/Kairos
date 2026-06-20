import { NextResponse } from "next/server";

import { tagSubtask } from "@/features/concepts/service";
import { conceptTagsSchema } from "@/features/concepts/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ subtaskId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { subtaskId } = await params;
    const payload = conceptTagsSchema.parse(await request.json());
    return NextResponse.json({
      concepts: await tagSubtask(userId, subtaskId, payload.tags),
    });
  } catch (error) {
    return apiError(error);
  }
}
