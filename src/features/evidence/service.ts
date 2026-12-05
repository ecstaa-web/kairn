import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { audit } from "@/server/audit-log";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import { storage } from "@/server/storage";
import { scanner } from "@/server/security/scanner";
import { rateLimit } from "@/server/security/rate-limit";
import { MAX_UPLOAD_BYTES, detectFileType, sanitizeFileName } from "@/server/security/file-type";
import { getCurrentAssessment } from "@/features/audit/service";

type EvidenceCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

const metaSchema = z.object({
  title: z.string().trim().min(2, "Donnez un titre à la preuve").max(160),
  validUntil: z.iso
    .date()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  questionId: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(64)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  actionId: z
    .string()
    .max(40)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type UploadResult =
  { ok: true; id: string; status: "CLEAN" | "INFECTED" | "ERROR" } | { ok: false; error: string };

/**
 * Dépôt d'une preuve : taille bornée, type réel vérifié (octets magiques, liste blanche), nom assaini,
 * empreinte SHA-256, stockage sous une clé aléatoire, analyse antivirus avant toute mise à disposition.
 * Un fichier infecté est supprimé du stockage aussitôt ; seule la trace reste.
 */
export async function uploadEvidence(
  ctx: EvidenceCtx,
  file: { name: string; bytes: Buffer },
  rawMeta: unknown,
): Promise<UploadResult> {
  assertCan(ctx, "evidence:upload");
  const rl = await rateLimit(`upload:${ctx.org.id}`, 60, 60 * 60_000);
  if (!rl.allowed) return { ok: false, error: "Trop de dépôts en une heure. Réessayez plus tard." };
  if (file.bytes.length === 0) return { ok: false, error: "Le fichier est vide." };
  if (file.bytes.length > MAX_UPLOAD_BYTES)
    return { ok: false, error: "Le fichier dépasse 15 Mo." };
  const meta = metaSchema.safeParse(rawMeta);
  if (!meta.success)
    return { ok: false, error: meta.error.issues[0]?.message ?? "Informations invalides." };
  const type = detectFileType(file.bytes, file.name);
  if (!type)
    return {
      ok: false,
      error:
        "Format non accepté. Formats possibles : PDF, images (PNG, JPEG, WebP), Word, Excel, PowerPoint, OpenDocument, CSV, texte.",
    };

  // Rattachements : la question doit exister dans l'audit courant, l'action dans l'organisation.
  const assessment = meta.data.questionId ? await getCurrentAssessment(ctx) : null;
  const answer = assessment
    ? await ctx.tdb.answer.findFirst({
        where: { assessmentId: assessment.id, questionId: meta.data.questionId },
      })
    : null;
  if (meta.data.questionId && !answer)
    return { ok: false, error: "Répondez d'abord à la question avant d'y joindre une preuve." };
  const action = meta.data.actionId
    ? await ctx.tdb.action.findFirst({ where: { id: meta.data.actionId } })
    : null;
  if (meta.data.actionId && !action) return { ok: false, error: "Action introuvable." };

  const sha256 = createHash("sha256").update(file.bytes).digest("hex");
  const storageKey = `org/${ctx.org.id}/${randomUUID()}.${type.ext}`;
  await storage().put(storageKey, file.bytes, type.mime);
  const evidence = await ctx.tdb.evidence.create({
    data: {
      organizationId: ctx.org.id,
      title: meta.data.title,
      fileName: sanitizeFileName(file.name, type.ext),
      storageKey,
      mimeType: type.mime,
      sizeBytes: file.bytes.length,
      sha256,
      validUntil: meta.data.validUntil ? new Date(`${meta.data.validUntil}T23:59:59Z`) : null,
      uploadedById: ctx.user.id,
      ...(answer ? { answers: { create: { answerId: answer.id } } } : {}),
      ...(action ? { actions: { create: { actionId: action.id } } } : {}),
    },
  });

  const verdict = await scanner().scan(file.bytes);
  await ctx.tdb.evidence.update({
    where: { id: evidence.id },
    data: { scanStatus: verdict.status },
  });
  if (verdict.status === "INFECTED") await storage().delete(storageKey);
  await audit({
    action: verdict.status === "INFECTED" ? "evidence.rejected_malware" : "evidence.uploaded",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "Evidence",
    targetId: evidence.id,
    metadata: {
      sha256,
      size: file.bytes.length,
      mime: type.mime,
      engine: verdict.engine,
      signature: verdict.signature ?? null,
    },
  });
  return { ok: true, id: evidence.id, status: verdict.status };
}

export async function listEvidence(ctx: EvidenceCtx) {
  assertCan(ctx, "evidence:read");
  return ctx.tdb.evidence.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: {
      answers: { include: { answer: { select: { questionId: true } } } },
      actions: { include: { action: { select: { id: true, title: true } } } },
    },
  });
}

/** Lecture d'une preuve pour téléchargement : seulement si elle est saine et non supprimée. */
export async function readEvidence(ctx: EvidenceCtx, id: string) {
  assertCan(ctx, "evidence:read");
  const ev = await ctx.tdb.evidence.findFirst({ where: { id, deletedAt: null } });
  if (!ev || ev.scanStatus !== "CLEAN") return null;
  const bytes = await storage().get(ev.storageKey);
  // Contrôle d'intégrité : le fichier servi est bien celui qui a été déposé et analysé.
  if (createHash("sha256").update(bytes).digest("hex") !== ev.sha256) return null;
  await audit({
    action: "evidence.downloaded",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "Evidence",
    targetId: id,
  });
  return { evidence: ev, bytes };
}

/** Suppression : la trace reste (journal, empreinte), le fichier est effacé du stockage. */
export async function deleteEvidence(ctx: EvidenceCtx, id: string): Promise<boolean> {
  assertCan(ctx, "evidence:delete");
  const ev = await ctx.tdb.evidence.findFirst({ where: { id, deletedAt: null } });
  if (!ev) return false;
  await ctx.tdb.evidence.update({ where: { id }, data: { deletedAt: new Date() } });
  await storage().delete(ev.storageKey);
  await audit({
    action: "evidence.deleted",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "Evidence",
    targetId: id,
  });
  return true;
}
