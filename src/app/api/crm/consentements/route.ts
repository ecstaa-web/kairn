import { NextResponse } from "next/server";
import { platformCtxOrThrow } from "@/server/auth/platform";
import { ForbiddenError } from "@/server/auth/guard";
import { consentRegisterCsv } from "@/features/crm/service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const ctx = await platformCtxOrThrow("crm:manage");
    const csv = await consentRegisterCsv(ctx);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kairn-registre-consentements-${new Date().toISOString().slice(0, 10)}.csv"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw err;
  }
}
