import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import { createInvitation } from "@/features/team/service";
import { getCurrentAssessment } from "@/features/audit/service";

export const TOOL_OPTIONS = [
  "Microsoft 365",
  "Google Workspace",
  "Pennylane",
  "Sage",
  "Cegid",
  "EBP",
  "QuickBooks",
  "Logiciel métier",
  "Serveur ou NAS sur site",
  "Sauvegarde en ligne",
  "Antivirus géré",
  "Aucun outil particulier",
] as const;

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(160),
  sector: z.string().regex(/^[a-z0-9-]+$/, "Choisissez un secteur"),
  headcount: z.coerce.number().int().min(1, "Effectif invalide").max(100_000),
  tools: z.array(z.enum(TOOL_OPTIONS)).max(TOOL_OPTIONS.length).default([]),
  invites: z.array(z.email("Adresse email invalide").max(254)).max(5).default([]),
});

/** Termine l'onboarding : l'organisation devient active, l'audit est prêt, les invitations partent. */
export async function completeOnboarding(
  ctx: Pick<Ctx, "tdb" | "role" | "user" | "org">,
  raw: unknown,
) {
  assertCan(ctx, "org:update");
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { ok: false as const, error: "Vérifiez les informations saisies.", fields };
  }
  const input = parsed.data;
  const org = await db.organization.update({
    where: { id: ctx.org.id },
    data: {
      name: input.name,
      sector: input.sector,
      headcount: input.headcount,
      tools: input.tools,
      status: ctx.org.status === "ONBOARDING" ? "ACTIVE" : ctx.org.status,
    },
  });
  const next = { ...ctx, org };
  await getCurrentAssessment(next);
  const failed: string[] = [];
  for (const email of new Set(input.invites.map((e) => e.trim().toLowerCase()))) {
    const res = await createInvitation(next, { email, role: "CLIENT_CONTRIBUTOR" });
    if (!res.ok) failed.push(email);
  }
  await audit({
    action: "org.onboarded",
    organizationId: org.id,
    actorId: ctx.user.id,
    metadata: { tools: input.tools.length, invites: input.invites.length },
  });
  await ctx.tdb.activity.create({
    data: {
      organizationId: org.id,
      actorId: ctx.user.id,
      kind: "org.onboarded",
      summary: "Espace configuré, audit prêt à démarrer",
    },
  });
  return { ok: true as const, failed };
}
