import { NextResponse } from "next/server";
import { routeCtx } from "@/server/auth/route";
import { ForbiddenError } from "@/server/auth/guard";
import { exportCsv } from "@/features/reports/csv";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const ctx = await routeCtx();
  if (!ctx) return new NextResponse("Non authentifié", { status: 401 });
  const { kind } = await params;
  if (kind !== "plan" && kind !== "reponses")
    return new NextResponse("Introuvable", { status: 404 });
  try {
    const csv = await exportCsv(ctx, kind);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kairn-${kind === "plan" ? "plan-action" : "reponses-audit"}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw err;
  }
}
