import { NextResponse } from "next/server";

import { getConceptDetail } from "@/features/concepts/service";
import { apiError, requireUserId } from "@/lib/api";

type Params = { params: Promise<{ conceptId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { conceptId } = await params;
    return NextResponse.json({ concept: await getConceptDetail(userId, conceptId) });
  } catch (error) {
    return apiError(error);
  }
}
