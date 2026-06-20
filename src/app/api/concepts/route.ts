import { NextResponse } from "next/server";

import { getKnowledgeRadar } from "@/features/concepts/service";
import { apiError, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json({ concepts: await getKnowledgeRadar(userId) });
  } catch (error) {
    return apiError(error);
  }
}
