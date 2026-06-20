import { NextResponse } from "next/server";
import { z } from "zod";

import { runLearningTreeAction } from "@/features/learning-tree/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

type Params = { params: Promise<{ nodeId: string }> };

const actionSchema = z.object({
  action: z.enum(["start_focus", "revise", "challenge", "open_notes"]),
});

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [{ nodeId }, payload] = await Promise.all([params, request.json()]);
    const parsed = actionSchema.parse(payload);
    return NextResponse.json(
      serializeForClient(
        await runLearningTreeAction(userId, decodeURIComponent(nodeId), parsed.action),
      ),
    );
  } catch (error) {
    return apiError(error);
  }
}
