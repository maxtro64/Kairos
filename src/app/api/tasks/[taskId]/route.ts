import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { deleteTask, updateTask } from "@/features/roadmap/service";
import { nodeUpdateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ taskId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { taskId } = await params;
    const task = await updateTask(
      userId,
      taskId,
      nodeUpdateSchema.parse(await request.json()),
    );
    return NextResponse.json({ task });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { taskId } = await params;
    await deleteTask(userId, taskId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
