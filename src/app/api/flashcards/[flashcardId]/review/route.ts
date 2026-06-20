import { NextResponse } from "next/server";

import { reviewFlashcard } from "@/features/flashcards/service";
import { reviewFlashcardSchema } from "@/features/flashcards/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ flashcardId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { flashcardId } = await params;
    const payload = reviewFlashcardSchema.parse(await request.json());
    const flashcard = await reviewFlashcard(userId, flashcardId, payload.difficulty);
    return NextResponse.json({ flashcard });
  } catch (error) {
    return apiError(error);
  }
}
