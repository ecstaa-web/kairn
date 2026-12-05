import { NextResponse } from "next/server";
import { routeCtx } from "@/server/auth/route";
import { ForbiddenError } from "@/server/auth/guard";
import { readEvidence } from "@/features/evidence/service";

export const runtime = "nodejs";

/** Téléchargement : toujours en pièce jointe, type figé, aucun rendu dans l'origine de l'application. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeCtx();
  if (!ctx) return new NextResponse("Non authentifié", { status: 401 });
  const { id } = await params;
  try {
    const res = await readEvidence(ctx, id);
    if (!res) return new NextResponse("Introuvable", { status: 404 });
    const name = res.evidence.fileName;
    return new NextResponse(new Uint8Array(res.bytes), {
      headers: {
        "Content-Type": res.evidence.mimeType,
        "Content-Length": String(res.bytes.length),
        "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return new NextResponse("Introuvable", { status: 404 });
    throw err;
  }
}
