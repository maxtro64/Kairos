import { NextResponse } from "next/server";

import { apiError, requireUserId } from "@/lib/api";
import { createRoadmap } from "@/features/roadmap/service";
import { nodeCreateSchema } from "@/features/roadmap/validation";

type Params = { params: Promise<{ goalId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { goalId } = await params;
    const payload = nodeCreateSchema.parse(await request.json());
    const roadmap = await createRoadmap(userId, goalId, payload);
    return NextResponse.json({ roadmap }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
