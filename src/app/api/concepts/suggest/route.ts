import { NextResponse } from "next/server";

import { suggestTagsForNote } from "@/features/concepts/service";
import { suggestConceptsSchema } from "@/features/concepts/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:concepts:suggest", {
    limit: 15,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const payload = suggestConceptsSchema.parse(await request.json());
    return NextResponse.json(await suggestTagsForNote(userId, payload.noteId));
  } catch (error) {
    return apiError(error);
  }
}
