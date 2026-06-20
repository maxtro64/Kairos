import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { createSubtask } from "@/features/roadmap/service";
import { nodeCreateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ taskId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { taskId } = await params;
    const subtask = await createSubtask(
      userId,
      taskId,
      nodeCreateSchema.parse(await request.json()),
    );
    return NextResponse.json({ subtask }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
