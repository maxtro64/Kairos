import { NextResponse } from "next/server";
import { z } from "zod";

import { createDoubtFromFocusSession } from "@/features/doubts/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

const doubtSchema = z.object({
  doubt: z.string().trim().min(1).max(2000),
});

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [{ sessionId }, payload] = await Promise.all([params, request.json()]);
    const doubt = await createDoubtFromFocusSession(
      userId,
      sessionId,
      doubtSchema.parse(payload),
    );
    return NextResponse.json({ doubt }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
