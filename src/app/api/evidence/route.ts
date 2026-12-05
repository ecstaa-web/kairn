import { NextResponse } from "next/server";
import { routeCtx, sameOrigin } from "@/server/auth/route";
import { ForbiddenError } from "@/server/auth/guard";
import { uploadEvidence } from "@/features/evidence/service";
import { MAX_UPLOAD_BYTES } from "@/server/security/file-type";

export const runtime = "nodejs";

/** Dépôt d'une preuve (multipart). Réponse JSON ; jamais de redirection. */
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json({ ok: false, error: "Origine refusée." }, { status: 403 });
  const ctx = await routeCtx();
  if (!ctx)
    return NextResponse.json(
      { ok: false, error: "Session expirée. Reconnectez-vous." },
      { status: 401 },
    );
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024)
    return NextResponse.json({ ok: false, error: "Le fichier dépasse 15 Mo." }, { status: 413 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Envoi illisible." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ ok: false, error: "Aucun fichier reçu." }, { status: 400 });
  try {
    const res = await uploadEvidence(
      ctx,
      { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) },
      {
        title: form.get("title"),
        validUntil: form.get("validUntil") ?? undefined,
        questionId: form.get("questionId") ?? undefined,
        actionId: form.get("actionId") ?? undefined,
      },
    );
    return NextResponse.json(res, { status: res.ok ? 201 : 422 });
  } catch (err) {
    if (err instanceof ForbiddenError)
      return NextResponse.json({ ok: false, error: "Accès refusé." }, { status: 403 });
    throw err;
  }
}
