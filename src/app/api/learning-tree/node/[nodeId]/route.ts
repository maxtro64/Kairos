import { NextResponse } from "next/server";

import { getLearningTreeNode } from "@/features/learning-tree/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

type Params = { params: Promise<{ nodeId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { nodeId } = await params;
    return NextResponse.json({
      node: serializeForClient(await getLearningTreeNode(userId, decodeURIComponent(nodeId))),
    });
  } catch (error) {
    return apiError(error);
  }
}
