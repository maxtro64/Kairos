import { NextResponse } from "next/server";

import { renderLearningReportPdf } from "@/features/reports/pdf";
import { buildRangeReport } from "@/features/reports/service";
import { reportRangeSchema } from "@/features/reports/validation";
import { apiError, requireUserId } from "@/lib/api";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const url = new URL(request.url);
    const payload = reportRangeSchema.parse({
      semesterStart: url.searchParams.get("start") ?? undefined,
    });
    const start = payload.semesterStart
      ? new Date(payload.semesterStart)
      : new Date(new Date().getFullYear(), 0, 1);
    const report = await buildRangeReport(userId, "semester", start);
    const pdfBuffer = await renderLearningReportPdf(report);
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="kairos-semester-${start.toISOString().slice(0, 10)}.pdf"`,
        "Cache-Control": "private, max-age=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
