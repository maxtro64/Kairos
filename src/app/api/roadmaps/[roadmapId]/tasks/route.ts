import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { createTask } from "@/features/roadmap/service";
import { nodeCreateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ roadmapId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { roadmapId } = await params;
    const task = await createTask(
      userId,
      roadmapId,
      nodeCreateSchema.parse(await request.json()),
    );
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
