import { NextResponse } from "next/server";
import { resolveSharedReport } from "@/features/reports/share";
import { renderReportPdf } from "@/server/pdf/report-pdf";

export const runtime = "nodejs";

/** PDF d'un rapport partagé : mêmes contrôles que la page (signature, expiration, révocation). */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await resolveSharedReport(token, { countView: false });
  if (!shared) return new NextResponse("Lien invalide ou expiré", { status: 404 });
  const pdf = await renderReportPdf(shared.data);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="kairn-rapport-${shared.data.generatedAt.slice(0, 10)}.pdf"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
