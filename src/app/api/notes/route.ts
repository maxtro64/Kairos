import { NextResponse } from "next/server";

import { createNote, listNotesContext } from "@/features/notes/service";
import { createNoteSchema, listNotesSchema } from "@/features/notes/validation";
import { apiError, requireUserId, withApiTiming } from "@/lib/api";

export async function GET(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const url = new URL(request.url);
    const filters = listNotesSchema.parse({
      take: url.searchParams.get("take") ?? undefined,
      skip: url.searchParams.get("skip") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      subtaskId: url.searchParams.get("subtaskId") ?? undefined,
      focusSessionId: url.searchParams.get("focusSessionId") ?? undefined,
    });
    return NextResponse.json(
      await withApiTiming("GET /api/notes", () =>
        listNotesContext(userId, filters),
      ),
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = createNoteSchema.parse(await request.json());
    const note = await createNote(userId, payload);
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
