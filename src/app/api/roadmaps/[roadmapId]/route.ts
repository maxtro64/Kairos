import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { deleteRoadmap, updateRoadmap } from "@/features/roadmap/service";
import { nodeUpdateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ roadmapId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { roadmapId } = await params;
    const roadmap = await updateRoadmap(
      userId,
      roadmapId,
      nodeUpdateSchema.parse(await request.json()),
    );
    return NextResponse.json({ roadmap });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { roadmapId } = await params;
    await deleteRoadmap(userId, roadmapId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
