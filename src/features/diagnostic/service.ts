import "server-only";
import type { Locale } from "@/i18n/config";
import { z } from "zod";
import { db } from "@/server/db";
import { env } from "@/config/env";
import { CONSENTS } from "@/config/consents";
import { getDiagnostic, getScoringConfig, getScoringFile } from "@/content/load";
import { evaluateDiagnostic, type DiagnosticResult } from "@/features/diagnostic/evaluate";
import { hmac, safeEqual } from "@/server/security/crypto";
import { LIMITS, rateLimit } from "@/server/security/rate-limit";
import { enqueue, QUEUES } from "@/server/jobs/queue";
import { renderEmail } from "@/server/email/render";
import { unsubscribeUrl } from "@/server/email/unsubscribe";
import { DiagnosticResultEmail } from "@/server/email/templates/diagnostic-result";
import { audit } from "@/server/audit-log";

const answerValue = z.enum(["yes", "partial", "no", "unknown"]);

export const diagnosticInput = z.object({
  answers: z.record(z.string().max(64), answerValue),
  sector: z
    .string()
    .max(40)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
  headcount: z.number().int().min(1).max(10_000).optional(),
});

export const reportRequestInput = z.object({
  token: z.string().max(200),
  email: z.email("Adresse email invalide").max(254),
  company: z.string().trim().max(120).optional(),
  consent: z.literal(true, "Votre accord est nécessaire pour recevoir le résultat."),
  marketing: z.boolean().default(false),
  prescriberCode: z
    .string()
    .regex(/^[A-Z0-9]{4,16}$/)
    .optional(),
});

export type ServiceError = { ok: false; error: "invalid" | "rate_limited" | "not_found" };

const diagSig = (id: string) => hmac(`diagnostic:${id}`).slice(0, 32);
export const diagnosticToken = (id: string) => `${id}.${diagSig(id)}`;
function readDiagnosticToken(token: string): string | null {
  const [id, s] = token.split(".");
  return id && s && safeEqual(diagSig(id), s) ? id : null;
}

/** Calcule et enregistre un diagnostic public (anonyme tant que l'email n'est pas donné). */
export async function submitDiagnostic(
  raw: unknown,
  ipHash: string | null,
  locale: Locale = "fr",
): Promise<{ ok: true; token: string; result: DiagnosticResult } | ServiceError> {
  const parsed = diagnosticInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  // Les textes d'action suivent la langue du visiteur ; ids, poids et barème sont identiques.
  const { questions } = getDiagnostic(locale);
  const ids = new Set(questions.map((q) => q.id));
  const keys = Object.keys(parsed.data.answers);
  if (keys.length !== questions.length || !keys.every((k) => ids.has(k)))
    return { ok: false, error: "invalid" };

  const rl = await rateLimit(
    `diagnostic:${ipHash ?? "unknown"}`,
    LIMITS.diagnostic.limit,
    LIMITS.diagnostic.windowMs,
  );
  if (!rl.allowed) return { ok: false, error: "rate_limited" };

  const result = evaluateDiagnostic(questions, parsed.data.answers, getScoringConfig());
  const row = await db.publicDiagnostic.create({
    data: {
      answers: parsed.data.answers,
      score: result.global,
      sector: parsed.data.sector || null,
      headcount: parsed.data.headcount ?? null,
    },
  });
  return { ok: true, token: diagnosticToken(row.id), result };
}

/**
 * Rattache un email au diagnostic : consentements horodatés et versionnés, lead CRM,
 * attribution prescripteur éventuelle, envoi du résultat par la file de tâches.
 */
export async function requestDiagnosticReport(
  raw: unknown,
  ipHash: string | null,
): Promise<
  { ok: true } | ServiceError | { ok: false; error: "validation"; fields: Record<string, string> }
> {
  const parsed = reportRequestInput.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "validation", fields };
  }
  const input = parsed.data;
  const id = readDiagnosticToken(input.token);
  if (!id) return { ok: false, error: "not_found" };

  const rl = await rateLimit(
    `diagnostic-email:${ipHash ?? "unknown"}`,
    10,
    LIMITS.diagnostic.windowMs,
  );
  if (!rl.allowed) return { ok: false, error: "rate_limited" };

  const diag = await db.publicDiagnostic.findUnique({ where: { id } });
  if (!diag) return { ok: false, error: "not_found" };
  const email = input.email.trim().toLowerCase();

  const prescriber = input.prescriberCode
    ? await db.prescriber.findUnique({ where: { code: input.prescriberCode } })
    : null;

  const lead = await db.$transaction(async (tx) => {
    const existing = await tx.lead.findUnique({ where: { email } });
    const lead = existing
      ? await tx.lead.update({
          where: { email },
          data: {
            company: existing.company ?? input.company ?? null,
            sector: existing.sector ?? diag.sector,
            headcount: existing.headcount ?? diag.headcount,
            prescriberCode: existing.prescriberCode ?? prescriber?.code ?? null,
            ...(input.marketing ? { marketingOptIn: true, unsubscribedAt: null } : {}),
          },
        })
      : await tx.lead.create({
          data: {
            email,
            company: input.company ?? null,
            sector: diag.sector,
            headcount: diag.headcount,
            source: "diagnostic",
            marketingOptIn: input.marketing,
            prescriberCode: prescriber?.code ?? null,
          },
        });
    if (input.marketing) await tx.emailSuppression.deleteMany({ where: { email } });
    await tx.publicDiagnostic.update({ where: { id }, data: { leadId: lead.id } });
    await tx.leadActivity.create({
      data: { leadId: lead.id, kind: "diagnostic", note: `Score ${diag.score}/100` },
    });
    await tx.consent.create({
      data: {
        email,
        purpose: CONSENTS.diagnosticReport.purpose,
        version: CONSENTS.diagnosticReport.version,
        granted: true,
        source: "diagnostic",
        ipHash,
      },
    });
    if (input.marketing)
      await tx.consent.create({
        data: {
          email,
          purpose: CONSENTS.marketing.purpose,
          version: CONSENTS.marketing.version,
          granted: true,
          source: "diagnostic",
          ipHash,
        },
      });
    if (prescriber && !existing?.prescriberCode)
      await tx.referral.create({
        data: { prescriberId: prescriber.id, leadEmail: email, status: "CLICKED" },
      });
    await audit(
      {
        action: "lead.diagnostic",
        targetType: "Lead",
        targetId: lead.id,
        ipHash,
        metadata: { marketing: input.marketing, prescriber: prescriber?.code ?? null },
      },
      tx,
    );
    return lead;
  });

  const { questions } = getDiagnostic();
  const result = evaluateDiagnostic(
    questions,
    diag.answers as Record<string, "yes" | "partial" | "no" | "unknown">,
    getScoringConfig(),
  );
  const domainLabels = Object.fromEntries(
    Object.entries(getScoringFile().domains).map(([k, v]) => [k, v.label]),
  );
  const { html, text } = await renderEmail(
    DiagnosticResultEmail({
      result,
      domainLabels,
      ctaUrl: `${env().APP_URL}/inscription?source=diagnostic`,
      unsubscribeUrl: lead.marketingOptIn ? unsubscribeUrl(email) : undefined,
    }),
  );
  await enqueue(QUEUES.email, {
    to: email,
    subject: `Votre score de conformité : ${result.global}/100`,
    html,
    text,
  });
  return { ok: true };
}
