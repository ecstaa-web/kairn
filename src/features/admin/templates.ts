import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertPlatform } from "@/server/auth/platform";
import { DEFAULT_TEMPLATES, fillTemplate } from "@/features/crm/sequence";
import type { Role } from "@/generated/prisma/enums";

type AdminCtx = { user: { id: string }; role: Role | null };

const guard = (ctx: AdminCtx) => assertPlatform(ctx, "admin:templates");

export const TEMPLATE_LABELS: Record<string, string> = {
  "sequence.1": "Relance J+2 après le diagnostic",
  "sequence.2": "Relance J+6 : facturation électronique",
  "sequence.3": "Relance J+13 : dernier message",
};

export const SAMPLE_VARS = { prenom: "Camille", entreprise: "Entreprise Exemple" };

const ALLOWED_VARS = new Set(["prenom", "entreprise"]);

/** Variables inconnues ({{x}}) : refusées pour qu'aucun email ne parte avec un trou. */
export function unknownVariables(text: string): string[] {
  return [...text.matchAll(/\{\{\s*([^}\s]*)\s*\}\}/g)]
    .map((m) => m[1]!)
    .filter((v) => !ALLOWED_VARS.has(v));
}

export const templateSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Objet trop court.")
    .max(200, "Objet trop long (200 caractères)."),
  body: z
    .string()
    .trim()
    .min(20, "Message trop court.")
    .max(5000, "Message trop long (5 000 caractères)."),
});

export async function listTemplates(ctx: AdminCtx) {
  guard(ctx);
  const stored = await db.emailTemplate.findMany();
  const byKey = new Map(stored.map((t) => [t.key, t]));
  return Object.entries(DEFAULT_TEMPLATES).map(([key, def]) => {
    const s = byKey.get(key);
    const current = s ? { subject: s.subject, body: s.body } : def;
    return {
      key,
      label: TEMPLATE_LABELS[key] ?? key,
      ...current,
      customized: Boolean(s),
      updatedAt: s?.updatedAt ?? null,
      preview: {
        subject: fillTemplate(current.subject, SAMPLE_VARS),
        body: fillTemplate(current.body, SAMPLE_VARS),
      },
    };
  });
}

export async function saveTemplate(ctx: AdminCtx, key: string, input: unknown) {
  guard(ctx);
  if (!(key in DEFAULT_TEMPLATES)) return { ok: false as const, error: "Modèle inconnu." };
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]!.message };
  const unknown = unknownVariables(`${parsed.data.subject}\n${parsed.data.body}`);
  if (unknown.length)
    return {
      ok: false as const,
      error: `Variable inconnue : {{${unknown[0]}}}. Seules {{prenom}} et {{entreprise}} existent.`,
    };
  await db.emailTemplate.upsert({
    where: { key },
    update: { ...parsed.data, updatedBy: ctx.user.id },
    create: { key, ...parsed.data, updatedBy: ctx.user.id },
  });
  await audit({
    action: "template.updated",
    actorId: ctx.user.id,
    targetType: "EmailTemplate",
    targetId: key,
  });
  return { ok: true as const };
}

/** Retour au texte d'origine (supprime la personnalisation). */
export async function resetTemplate(ctx: AdminCtx, key: string) {
  guard(ctx);
  if (!(key in DEFAULT_TEMPLATES)) return { ok: false as const, error: "Modèle inconnu." };
  await db.emailTemplate.deleteMany({ where: { key } });
  await audit({
    action: "template.reset",
    actorId: ctx.user.id,
    targetType: "EmailTemplate",
    targetId: key,
  });
  return { ok: true as const };
}
