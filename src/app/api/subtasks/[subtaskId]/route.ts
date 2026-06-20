import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { deleteSubtask, updateSubtask } from "@/features/roadmap/service";
import { nodeUpdateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ subtaskId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { subtaskId } = await params;
    const subtask = await updateSubtask(
      userId,
      subtaskId,
      nodeUpdateSchema.parse(await request.json()),
    );
    return NextResponse.json({ subtask });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { subtaskId } = await params;
    await deleteSubtask(userId, subtaskId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
