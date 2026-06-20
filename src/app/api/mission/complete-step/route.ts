import { NextResponse } from "next/server";
import { z } from "zod";

import { completeMissionStep } from "@/features/mission/service";
import { apiError, requireUserId } from "@/lib/api";
import { serializeForClient } from "@/lib/serialize";

const completeStepSchema = z.object({
  stepId: z.string().min(3),
});

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = completeStepSchema.parse(await request.json());
    return NextResponse.json({
      mission: serializeForClient(await completeMissionStep(userId, payload.stepId)),
    });
  } catch (error) {
    return apiError(error);
  }
}
