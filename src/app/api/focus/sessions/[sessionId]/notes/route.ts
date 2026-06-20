import { NextResponse } from "next/server";
import { z } from "zod";

import { saveFocusSessionNote } from "@/features/timer/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ sessionId: string }> };

const focusNoteSchema = z.object({
  title: z.string().trim().max(120).optional(),
  contentText: z.string().trim().min(1).max(20_000),
});

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [{ sessionId }, payload] = await Promise.all([params, request.json()]);
    const note = await saveFocusSessionNote(userId, sessionId, focusNoteSchema.parse(payload));
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
