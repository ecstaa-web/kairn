import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { enqueue, QUEUES } from "@/server/jobs/queue";
import { renderEmail } from "@/server/email/render";
import { TextEmail } from "@/server/email/templates/text-email";
import { unsubscribe, unsubscribeUrl } from "@/server/email/unsubscribe";
import { assertPlatform } from "@/server/auth/platform";
import { parseCsv, toCsv } from "@/lib/csv";
import type { LeadStage, Role } from "@/generated/prisma/enums";
import { DEFAULT_TEMPLATES, fillTemplate, nextSequenceStep, STAGES } from "./sequence";

type CrmCtx = { user: { id: string }; role: Role | null };

const guard = (ctx: CrmCtx) => assertPlatform(ctx, "crm:manage");

/** Pipeline : prospects par étape, du plus récent au plus ancien. */
export async function getPipeline(ctx: CrmCtx) {
  guard(ctx);
  const leads = await db.lead.findMany({
    orderBy: { updatedAt: "desc" },
    take: 600,
    select: {
      id: true,
      email: true,
      name: true,
      company: true,
      sector: true,
      headcount: true,
      stage: true,
      source: true,
      marketingOptIn: true,
      unsubscribedAt: true,
      sequenceStep: true,
      nextFollowUpAt: true,
      prescriberCode: true,
      createdAt: true,
      diagnostics: { select: { score: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  return STAGES.map((stage) => ({ stage, leads: leads.filter((l) => l.stage === stage) }));
}

export async function getLead(ctx: CrmCtx, id: string) {
  guard(ctx);
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      activities: { orderBy: { createdAt: "desc" }, take: 50 },
      diagnostics: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!lead) return null;
  const consents = await db.consent.findMany({
    where: { email: lead.email },
    orderBy: { createdAt: "desc" },
  });
  const suppressed = await db.emailSuppression.findUnique({ where: { email: lead.email } });
  return { lead, consents, suppressed: Boolean(suppressed) };
}

const stageSchema = z.enum(STAGES as [LeadStage, ...LeadStage[]]);

export async function moveLead(ctx: CrmCtx, id: string, rawStage: unknown) {
  guard(ctx);
  const stage = stageSchema.parse(rawStage);
  const lead = await db.lead.findUnique({ where: { id }, select: { stage: true } });
  if (!lead) return { ok: false as const, error: "Prospect introuvable." };
  if (lead.stage === stage) return { ok: true as const };
  await db.$transaction([
    db.lead.update({ where: { id }, data: { stage } }),
    db.leadActivity.create({
      data: { leadId: id, kind: "stage", note: `${lead.stage} → ${stage}`, authorId: ctx.user.id },
    }),
  ]);
  await audit({
    action: "crm.lead_moved",
    actorId: ctx.user.id,
    targetType: "Lead",
    targetId: id,
    metadata: { from: lead.stage, to: stage },
  });
  return { ok: true as const };
}

const noteSchema = z.object({
  note: z.string().trim().min(1, "Note vide.").max(2000),
  followUp: z.iso.date().optional().or(z.literal("")),
});

export async function addNote(ctx: CrmCtx, id: string, raw: unknown) {
  guard(ctx);
  const parsed = noteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]!.message };
  const { note, followUp } = parsed.data;
  await db.$transaction([
    db.leadActivity.create({ data: { leadId: id, kind: "note", note, authorId: ctx.user.id } }),
    db.lead.update({
      where: { id },
      data: {
        nextFollowUpAt: followUp ? new Date(`${followUp}T09:00:00Z`) : undefined,
        stage: undefined,
      },
    }),
  ]);
  return { ok: true as const };
}

/** Désinscription manuelle (demande reçue par téléphone, email…), même effet que le lien. */
export async function unsubscribeLead(ctx: CrmCtx, id: string) {
  guard(ctx);
  const lead = await db.lead.findUnique({ where: { id }, select: { email: true } });
  if (!lead) return { ok: false as const, error: "Prospect introuvable." };
  await unsubscribe(lead.email, "crm");
  await db.leadActivity.create({
    data: { leadId: id, kind: "unsubscribe", authorId: ctx.user.id },
  });
  return { ok: true as const };
}

const HEADERS: Record<string, "email" | "name" | "company" | "sector" | "headcount" | "consent"> = {
  email: "email",
  "e-mail": "email",
  courriel: "email",
  nom: "name",
  name: "name",
  contact: "name",
  entreprise: "company",
  societe: "company",
  société: "company",
  company: "company",
  secteur: "sector",
  sector: "sector",
  effectif: "headcount",
  salaries: "headcount",
  salariés: "headcount",
  headcount: "headcount",
  consentement: "consent",
  "consentement marketing": "consent",
  optin: "consent",
};
export const IMPORT_MAX_ROWS = 2000;
const emailSchema = z.email().max(254);

/**
 * Import CSV de prospects. Colonnes reconnues : email (obligatoire), nom, entreprise, secteur,
 * effectif, consentement. Le consentement marketing n'est retenu que sur « oui » explicite et
 * il est inscrit au registre avec sa source ; un prospect existant garde son étape et son
 * historique ; une adresse désinscrite n'est jamais réabonnée par un import.
 */
export async function importLeads(ctx: CrmCtx, csvText: string, sourceLabel: string) {
  guard(ctx);
  const rows = parseCsv(csvText);
  if (rows.length < 2)
    return { ok: false as const, error: "Le fichier ne contient aucune ligne de données." };
  const header = rows[0]!.map((h) => HEADERS[h.toLowerCase().trim()] ?? null);
  const at = (row: string[], key: string) => {
    const i = header.indexOf(key as never);
    return i === -1 ? "" : (row[i] ?? "").trim();
  };
  if (!header.includes("email"))
    return { ok: false as const, error: "Colonne « email » introuvable." };
  const data = rows.slice(1);
  if (data.length > IMPORT_MAX_ROWS)
    return { ok: false as const, error: `Au plus ${IMPORT_MAX_ROWS} lignes par import.` };

  const result = { created: 0, updated: 0, errors: [] as { line: number; reason: string }[] };
  const source = `import:${sourceLabel.slice(0, 60)}`;
  for (const [i, row] of data.entries()) {
    const line = i + 2;
    const email = at(row, "email").toLowerCase();
    if (!emailSchema.safeParse(email).success) {
      result.errors.push({ line, reason: "email invalide" });
      continue;
    }
    const headcountRaw = at(row, "headcount").replace(/\s/g, "");
    const headcount = /^\d{1,6}$/.test(headcountRaw) ? Number(headcountRaw) : null;
    const optIn = /^(oui|yes|true|1)$/i.test(at(row, "consent"));
    const suppressed = await db.emailSuppression.findUnique({ where: { email } });
    const existing = await db.lead.findUnique({ where: { email } });
    const fields = {
      name: at(row, "name").slice(0, 120) || undefined,
      company: at(row, "company").slice(0, 160) || undefined,
      sector: at(row, "sector").slice(0, 60) || undefined,
      headcount: headcount ?? undefined,
    };
    await db.$transaction(async (tx) => {
      const lead = existing
        ? await tx.lead.update({
            where: { id: existing.id },
            data: { ...fields, ...(optIn && !suppressed ? { marketingOptIn: true } : {}) },
          })
        : await tx.lead.create({
            data: { email, ...fields, source, marketingOptIn: optIn && !suppressed },
          });
      await tx.leadActivity.create({
        data: { leadId: lead.id, kind: "import", note: source, authorId: ctx.user.id },
      });
      if (optIn && !suppressed)
        await tx.consent.create({
          data: { email, purpose: "marketing", version: "import", granted: true, source },
        });
    });
    if (existing) result.updated += 1;
    else result.created += 1;
  }
  await audit({
    action: "crm.import",
    actorId: ctx.user.id,
    metadata: {
      source,
      created: result.created,
      updated: result.updated,
      errors: result.errors.length,
    },
  });
  return { ok: true as const, ...result };
}

/** Registre des consentements (preuve : date, finalité, version, source), filtrable par email. */
export async function consentRegister(ctx: CrmCtx, email?: string) {
  guard(ctx);
  const q = email?.trim().toLowerCase();
  return db.consent.findMany({
    where: q ? { email: { contains: q } } : {},
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      email: true,
      purpose: true,
      version: true,
      granted: true,
      source: true,
      createdAt: true,
      organization: { select: { name: true } },
    },
  });
}

export async function consentRegisterCsv(ctx: CrmCtx) {
  guard(ctx);
  const rows = await db.consent.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      email: true,
      purpose: true,
      version: true,
      granted: true,
      source: true,
      createdAt: true,
      organization: { select: { name: true } },
    },
  });
  await audit({
    action: "crm.consents_exported",
    actorId: ctx.user.id,
    metadata: { rows: rows.length },
  });
  return toCsv(
    ["Date (UTC)", "Email", "Organisation", "Finalité", "Version", "Décision", "Source"],
    rows.map((c) => [
      c.createdAt.toISOString(),
      c.email ?? "",
      c.organization?.name ?? "",
      c.purpose,
      c.version,
      c.granted ? "accordé" : "retiré",
      c.source,
    ]),
  );
}

/** Modèle d'email : version modifiée en base si elle existe, sinon modèle par défaut. */
export async function loadTemplate(key: string) {
  const stored = await db.emailTemplate.findUnique({ where: { key } });
  return stored ?? { key, ...DEFAULT_TEMPLATES[key]! };
}

/**
 * Passe quotidienne de la séquence. Chaque envoi est réservé par une mise à jour conditionnelle
 * (sequenceStep inchangé) : deux passes concurrentes n'envoient jamais deux fois le même email.
 */
export async function runCrmSequence(now = new Date()) {
  const candidates = await db.lead.findMany({
    where: {
      marketingOptIn: true,
      unsubscribedAt: null,
      stage: { in: ["NEW", "CONTACTED"] },
      sequenceStep: { lt: 3 },
    },
    take: 500,
  });
  let sent = 0;
  for (const lead of candidates) {
    const suppressed = Boolean(
      await db.emailSuppression.findUnique({ where: { email: lead.email } }),
    );
    const step = nextSequenceStep(lead, now, suppressed);
    if (!step) continue;
    const claimed = await db.lead.updateMany({
      where: { id: lead.id, sequenceStep: lead.sequenceStep },
      data: { sequenceStep: step.step },
    });
    if (claimed.count !== 1) continue;
    const tpl = await loadTemplate(step.template);
    const vars = {
      prenom: lead.name?.split(/\s+/)[0] ?? "",
      entreprise: lead.company ?? "votre entreprise",
    };
    const subject = fillTemplate(tpl.subject, vars);
    const unsub = unsubscribeUrl(lead.email);
    const { html, text } = await renderEmail(
      TextEmail({ preview: subject, body: fillTemplate(tpl.body, vars), unsubscribeUrl: unsub }),
    );
    await enqueue(QUEUES.email, {
      to: lead.email,
      subject,
      html,
      text,
      unsubscribeUrl: unsub,
      marketing: true,
    });
    await db.leadActivity.create({
      data: { leadId: lead.id, kind: "email", note: `Séquence, étape ${step.step} : ${subject}` },
    });
    sent += 1;
  }
  return { sent };
}
