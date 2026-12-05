import { NextResponse } from "next/server";
import { routeCtx } from "@/server/auth/route";
import { ForbiddenError } from "@/server/auth/guard";
import { getReport } from "@/features/reports/data";
import { renderReportPdf } from "@/server/pdf/report-pdf";
import { audit } from "@/server/audit-log";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeCtx();
  if (!ctx) return new NextResponse("Non authentifié", { status: 401 });
  const { id } = await params;
  try {
    const report = await getReport(ctx, id);
    if (!report) return new NextResponse("Introuvable", { status: 404 });
    const pdf = await renderReportPdf(report.data);
    await audit({
      action: "report.downloaded",
      organizationId: ctx.org.id,
      actorId: ctx.user.id,
      targetType: "Report",
      targetId: id,
    });
    const day = report.createdAt.toISOString().slice(0, 10);
    const name = `kairn-${report.kind === "EXECUTIVE" ? "synthese" : "rapport-detaille"}-${day}.pdf`;
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw err;
  }
}
