import { NextResponse } from "next/server";

import { uploadNoteImage } from "@/features/notes/storage";
import { apiError, apiRateLimitAsync, requireUserId } from "@/lib/api";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const limited = await apiRateLimitAsync(userId, "upload:notes-image", {
      limit: 10,
      windowMs: 60_000,
    });
    if (limited) return limited;

    const formData = await request.formData();
    const file = formData.get("file");
    const noteId = formData.get("noteId");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    const asset = await uploadNoteImage(
      userId,
      file,
      typeof noteId === "string" ? noteId : null,
    );

    return NextResponse.json({ asset });
  } catch (error) {
    return apiError(error);
  }
}
