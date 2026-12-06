import { NextResponse } from "next/server";
import { platformCtxOrThrow } from "@/server/auth/platform";
import { ForbiddenError } from "@/server/auth/guard";
import { exportReferentialVersion } from "@/features/admin/referentials";

export const runtime = "nodejs";

/** Export JSON d'une version du socle (super-administrateur). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await platformCtxOrThrow("admin:referentials");
    const { id } = await params;
    const file = await exportReferentialVersion(ctx, id);
    if (!file) return new NextResponse("Introuvable", { status: 404 });
    return new NextResponse(file.json, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${file.fileName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw e;
  }
}
