import { NextResponse } from "next/server";

import { renderLearningReportPdf } from "@/features/reports/pdf";
import { buildSubtaskReport } from "@/features/reports/service";
import { apiError, requireUserId } from "@/lib/api";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subtaskId: string }> },
) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { subtaskId } = await params;
    const report = await buildSubtaskReport(userId, subtaskId);
    const pdfBuffer = await renderLearningReportPdf(report);
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${subtaskId}-learning-report.pdf"`,
        "Cache-Control": "private, max-age=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
