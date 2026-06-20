import { NextResponse } from "next/server";

import { getLearningTree } from "@/features/learning-tree/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({ tree: serializeForClient(await getLearningTree(userId)) });
  } catch (error) {
    return apiError(error);
  }
}
