import { NextResponse } from "next/server";

import { deleteNote, getNote, updateNote } from "@/features/notes/service";
import { updateNoteSchema } from "@/features/notes/validation";
import type { Prisma } from "@/generated/prisma/client";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ noteId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { noteId } = await params;
    const note = await getNote(userId, noteId);
    if (!note) return NextResponse.json({ error: "Note not found" }, { status: 404 });
    return NextResponse.json({ note });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { noteId } = await params;
    const payload = updateNoteSchema.parse(await request.json());
    const note = await updateNote(userId, noteId, {
      ...payload,
      contentJson: payload.contentJson as Prisma.InputJsonValue,
    });
    return NextResponse.json({ note });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { noteId } = await params;
    return NextResponse.json(await deleteNote(userId, noteId));
  } catch (error) {
    return apiError(error);
  }
}
