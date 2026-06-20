import { NextResponse } from "next/server";

import { createDoubt, listDoubts } from "@/features/doubts/service";
import { createDoubtSchema, listDoubtsSchema } from "@/features/doubts/validation";
import { apiError, requireUserId } from "@/lib/api";

export async function GET(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const url = new URL(request.url);
    const filters = listDoubtsSchema.parse({
      status: url.searchParams.get("status") ?? undefined,
      take: url.searchParams.get("take") ?? undefined,
      skip: url.searchParams.get("skip") ?? undefined,
    });
    return NextResponse.json(await listDoubts(userId, filters));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const payload = createDoubtSchema.parse(await request.json());
    const doubt = await createDoubt(userId, payload);
    return NextResponse.json({ doubt }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
