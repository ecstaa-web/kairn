import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { env } from "@/config/env";
import { CONSENTS } from "@/config/consents";
import { audit } from "@/server/audit-log";
import { hashPassword, passwordSchema } from "@/server/auth/password";
import { revokeAllSessions } from "@/server/auth/session";
import { newTotpSecret, verifyTotp } from "@/server/auth/totp";
import { decrypt, encrypt, signedToken, verifySignedToken } from "@/server/security/crypto";
import { LIMITS, rateLimit } from "@/server/security/rate-limit";
import { isValidSiren, normalizeSiren } from "@/lib/siren";
import { enqueue, QUEUES } from "@/server/jobs/queue";
import { renderEmail } from "@/server/email/render";
import { PasswordResetEmail } from "@/server/email/templates/password-reset";

export type FieldErrors = Record<string, string>;
export type ServiceResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: string; fields?: FieldErrors };

function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  email: z
    .email("Adresse email invalide")
    .max(254)
    .transform((e) => e.trim().toLowerCase()),
  password: passwordSchema,
  company: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(160),
  siren: z
    .string()
    .transform(normalizeSiren)
    .refine(isValidSiren, "SIREN invalide : 9 chiffres, clé de contrôle incorrecte"),
  sector: z.string().regex(/^[a-z0-9-]+$/, "Choisissez un secteur"),
  headcount: z.coerce.number().int("Effectif invalide").min(1, "Effectif invalide").max(100_000),
  terms: z.literal(true, "Vous devez accepter les conditions pour créer un compte."),
  marketing: z.boolean().default(false),
  plan: z
    .string()
    .regex(/^[a-z]+$/)
    .optional(),
  prescriberCode: z
    .string()
    .regex(/^[A-Z0-9]{4,16}$/)
    .optional(),
});

/**
 * Crée un compte dirigeant et son organisation (statut ONBOARDING), avec les consentements
 * horodatés et versionnés. Le message en cas d'email ou de SIREN déjà utilisé reste neutre.
 */
export async function signup(
  raw: unknown,
  ipHash: string | null,
): Promise<ServiceResult<{ userId: string; organizationId: string }>> {
  const rl = await rateLimit(
    `signup:${ipHash ?? "unknown"}`,
    LIMITS.signup.limit,
    LIMITS.signup.windowMs,
  );
  if (!rl.allowed) return { ok: false, error: "Trop de tentatives. Réessayez dans une heure." };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: "Vérifiez les champs signalés.", fields: fieldErrors(parsed.error) };
  const input = parsed.data;

  const [existingUser, existingOrg] = await Promise.all([
    db.user.findUnique({ where: { email: input.email } }),
    db.organization.findUnique({ where: { siren: input.siren } }),
  ]);
  if (existingUser || existingOrg)
    return {
      ok: false,
      error:
        "Impossible de créer ce compte. Si votre entreprise ou votre adresse est déjà inscrite, connectez-vous ou demandez une invitation à votre dirigeant.",
    };

  const prescriber = input.prescriberCode
    ? await db.prescriber.findUnique({ where: { code: input.prescriberCode } })
    : null;
  const passwordHash = await hashPassword(input.password);

  const { user, org } = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email: input.email, name: input.name, passwordHash },
    });
    const referral = prescriber
      ? await tx.referral.create({
          data: { prescriberId: prescriber.id, leadEmail: input.email, status: "SIGNED_UP" },
        })
      : null;
    const org = await tx.organization.create({
      data: {
        name: input.company,
        siren: input.siren,
        sector: input.sector,
        headcount: input.headcount,
        status: "ONBOARDING",
        referralId: referral?.id ?? null,
      },
    });
    await tx.membership.create({
      data: { userId: user.id, organizationId: org.id, role: "CLIENT_OWNER" },
    });
    const consents = [
      { ...CONSENTS.terms, granted: true },
      ...(input.marketing ? [{ ...CONSENTS.marketing, granted: true }] : []),
    ];
    for (const c of consents)
      await tx.consent.create({
        data: {
          organizationId: org.id,
          userId: user.id,
          email: input.email,
          purpose: c.purpose,
          version: c.version,
          granted: true,
          source: "signup",
          ipHash,
        },
      });
    await tx.lead.updateMany({ where: { email: input.email }, data: { stage: "WON" } });
    await audit(
      {
        action: "org.created",
        organizationId: org.id,
        actorId: user.id,
        targetType: "Organization",
        targetId: org.id,
        ipHash,
        metadata: { plan: input.plan ?? null, prescriber: prescriber?.code ?? null },
      },
      tx,
    );
    return { user, org };
  });
  return { ok: true, userId: user.id, organizationId: org.id };
}

/** Demande de réinitialisation : réponse identique que l'adresse existe ou non. */
export async function requestPasswordReset(
  emailInput: string,
  ipHash: string | null,
): Promise<void> {
  const email = emailInput.trim().toLowerCase();
  const rl = await rateLimit(
    `reset:${ipHash ?? "unknown"}`,
    LIMITS.passwordReset.limit,
    LIMITS.passwordReset.windowMs,
  );
  const rlEmail = await rateLimit(`reset:email:${email}`, 3, LIMITS.passwordReset.windowMs);
  if (!rl.allowed || !rlEmail.allowed) return;
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) return;
  const { token, tokenHash } = signedToken();
  await db.passwordReset.create({
    data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60_000) },
  });
  await audit({ action: "auth.password_reset_requested", actorId: user.id, ipHash });
  const { html, text } = await renderEmail(
    PasswordResetEmail({ name: user.name, url: `${env().APP_URL}/mot-de-passe-oublie/${token}` }),
  );
  await enqueue(QUEUES.email, {
    to: user.email,
    subject: "Réinitialiser votre mot de passe Kairn",
    html,
    text,
  });
}

export async function resetPassword(
  token: string,
  password: string,
  ipHash: string | null,
): Promise<ServiceResult> {
  const pw = passwordSchema.safeParse(password);
  if (!pw.success)
    return {
      ok: false,
      error: pw.error.issues[0]?.message ?? "Mot de passe invalide",
      fields: { password: pw.error.issues[0]?.message ?? "" },
    };
  const tokenHash = verifySignedToken(token);
  if (!tokenHash) return { ok: false, error: "Ce lien n'est pas valide ou a expiré." };
  const reset = await db.passwordReset.findUnique({ where: { tokenHash } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date())
    return { ok: false, error: "Ce lien n'est pas valide ou a expiré." };
  const passwordHash = await hashPassword(pw.data);
  const applied = await db.$transaction(async (tx) => {
    // Usage unique garanti même en cas de double soumission : la mise à jour conditionnelle échoue la seconde fois.
    const used = await tx.passwordReset.updateMany({
      where: { id: reset.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (used.count !== 1) return false;
    await tx.user.update({
      where: { id: reset.userId },
      data: { passwordHash, failedLogins: 0, lockedUntil: null, lockoutLevel: 0 },
    });
    await audit({ action: "auth.password_reset", actorId: reset.userId, ipHash }, tx);
    return true;
  });
  if (!applied) return { ok: false, error: "Ce lien n'est pas valide ou a expiré." };
  await revokeAllSessions(reset.userId);
  return { ok: true };
}

/** Prépare l'activation de la double authentification : secret chiffré, en attente de confirmation. */
export async function beginTotpEnrollment(userId: string): Promise<string> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.totpEnabledAt) throw new Error("TOTP déjà activé");
  if (user.totpSecretEnc) return decrypt(user.totpSecretEnc);
  const secret = newTotpSecret();
  await db.user.update({ where: { id: userId }, data: { totpSecretEnc: encrypt(secret) } });
  return secret;
}

async function checkCode(userId: string, code: string, ipHash: string | null): Promise<boolean> {
  const rl = await rateLimit(`totp:${userId}`, 5, 5 * 60_000);
  if (!rl.allowed) return false;
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.totpSecretEnc) return false;
  const step = await verifyTotp(decrypt(user.totpSecretEnc), code, user.totpLastStep);
  if (step === null) {
    await audit({ action: "auth.totp_failed", actorId: userId, ipHash });
    return false;
  }
  await db.user.update({ where: { id: userId }, data: { totpLastStep: step } });
  return true;
}

export async function confirmTotpEnrollment(
  userId: string,
  sessionId: string,
  code: string,
  ipHash: string | null,
): Promise<boolean> {
  if (!(await checkCode(userId, code, ipHash))) return false;
  await db.user.update({ where: { id: userId }, data: { totpEnabledAt: new Date() } });
  await db.session.update({ where: { id: sessionId }, data: { mfaVerifiedAt: new Date() } });
  await audit({ action: "auth.totp_enabled", actorId: userId, ipHash });
  return true;
}

export async function verifySessionTotp(
  userId: string,
  sessionId: string,
  code: string,
  ipHash: string | null,
): Promise<boolean> {
  if (!(await checkCode(userId, code, ipHash))) return false;
  await db.session.update({ where: { id: sessionId }, data: { mfaVerifiedAt: new Date() } });
  await audit({ action: "auth.totp_verified", actorId: userId, ipHash });
  return true;
}
