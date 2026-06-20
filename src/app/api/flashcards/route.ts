import { NextResponse } from "next/server";

import { generateFlashcards, listFlashcardContext } from "@/features/flashcards/service";
import { generateFlashcardsSchema } from "@/features/flashcards/validation";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await listFlashcardContext(userId));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await apiRateLimitAsync(userId, "ai:flashcards:generate", {
    limit: 12,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const payload = generateFlashcardsSchema.parse(await request.json());
    const flashcards = await generateFlashcards(
      userId,
      payload.noteId,
      payload.conceptId,
    );
    return NextResponse.json({ flashcards }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
