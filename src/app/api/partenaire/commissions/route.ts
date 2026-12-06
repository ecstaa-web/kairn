import { NextResponse } from "next/server";
import { platformCtxOrThrow } from "@/server/auth/platform";
import { ForbiddenError } from "@/server/auth/guard";
import { commissionsCsv } from "@/features/referral/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const ctx = await platformCtxOrThrow("referral:read");
    const raw = new URL(request.url).searchParams.get("mois");
    const period = raw && /^\d{4}-\d{2}$/.test(raw) ? raw : undefined;
    const csv = await commissionsCsv(ctx, period);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kairn-commissions-${period ?? "toutes"}.csv"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw err;
  }
}
