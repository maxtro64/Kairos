import { NextResponse } from "next/server";

import { tagNote } from "@/features/concepts/service";
import { conceptTagsSchema } from "@/features/concepts/validation";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ noteId: string }> };

export async function POST(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { noteId } = await params;
    const payload = conceptTagsSchema.parse(await request.json());
    return NextResponse.json({ concepts: await tagNote(userId, noteId, payload.tags) });
  } catch (error) {
    return apiError(error);
  }
}
