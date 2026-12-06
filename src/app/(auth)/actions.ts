"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authenticate } from "@/server/auth/authenticate";
import {
  createSessionRecord,
  destroyCurrentSession,
  getSession,
  setSessionCookie,
} from "@/server/auth/session";
import { clientIpHash } from "@/server/http";
import { audit } from "@/server/audit-log";
import {
  confirmTotpEnrollment,
  requestPasswordReset,
  resetPassword,
  signup,
  verifySessionTotp,
} from "@/features/auth/service";
import { acceptInvitation } from "@/features/team/service";
import { REFERRAL_COOKIE, verifyReferralCookie } from "@/features/referral/service";
import { db } from "@/server/db";

export type FormState =
  | {
      error?: string;
      fields?: Record<string, string>;
      values?: Record<string, string>;
      done?: boolean;
    }
  | undefined;

/** Destination après connexion : chemin interne uniquement (jamais d'URL externe). */
function safeNext(raw: FormDataEntryValue | null): string {
  const s = typeof raw === "string" ? raw : "";
  return /^\/app(\/[\w\-/]*)?$/.test(s) ? s : "/app";
}

async function userAgent() {
  return (await headers()).get("user-agent");
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: z.string().max(254), password: z.string().max(200) })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Email ou mot de passe incorrect." };
  const ipHash = await clientIpHash();
  const res = await authenticate(parsed.data.email, parsed.data.password, ipHash);
  if (!res.ok) {
    const error =
      res.reason === "rate_limited"
        ? "Trop de tentatives. Patientez quelques minutes avant de réessayer."
        : res.reason === "locked"
          ? "Compte temporairement verrouillé après plusieurs échecs. Réessayez plus tard ou réinitialisez votre mot de passe."
          : "Email ou mot de passe incorrect.";
    return { error, values: { email: parsed.data.email } };
  }
  const { token, expiresAt } = await createSessionRecord({
    userId: res.user.id,
    mfaVerified: false,
    ipHash,
    userAgent: await userAgent(),
  });
  await setSessionCookie(token, expiresAt);
  const next = safeNext(form.get("suite"));
  if (res.mfa === "verify")
    redirect(`/connexion/double-authentification?suite=${encodeURIComponent(next)}`);
  if (res.mfa === "enroll") redirect("/connexion/double-authentification/activer");
  redirect(next);
}

export async function totpAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const ok = await verifySessionTotp(
    session.userId,
    session.id,
    String(form.get("code") ?? ""),
    await clientIpHash(),
  );
  if (!ok)
    return {
      error:
        "Code incorrect ou expiré. Utilisez le code affiché maintenant dans votre application.",
    };
  redirect(safeNext(form.get("suite")));
}

export async function enrollTotpAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const ok = await confirmTotpEnrollment(
    session.userId,
    session.id,
    String(form.get("code") ?? ""),
    await clientIpHash(),
  );
  if (!ok)
    return {
      error: "Code incorrect. Vérifiez l'heure de votre téléphone et saisissez le code actuel.",
    };
  redirect("/app");
}

export async function signupAction(_: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    ["name", "email", "company", "siren", "sector", "headcount", "plan", "ref"].map((k) => [
      k,
      String(form.get(k) ?? ""),
    ]),
  );
  const ipHash = await clientIpHash();
  const res = await signup(
    {
      ...values,
      password: String(form.get("password") ?? ""),
      terms: form.get("terms") === "on",
      marketing: form.get("marketing") === "on",
      plan: values.plan || undefined,
      prescriberCode: values.ref || undefined,
    },
    ipHash,
    verifyReferralCookie((await cookies()).get(REFERRAL_COOKIE)?.value),
  );
  if (!res.ok) return { error: res.error, fields: res.fields, values };
  const { token, expiresAt } = await createSessionRecord({
    userId: res.userId,
    mfaVerified: false,
    ipHash,
    userAgent: await userAgent(),
    activeOrgId: res.organizationId,
  });
  await setSessionCookie(token, expiresAt);
  redirect("/app/bienvenue");
}

export async function forgotAction(_: FormState, form: FormData): Promise<FormState> {
  await requestPasswordReset(String(form.get("email") ?? ""), await clientIpHash());
  return { done: true };
}

export async function resetAction(_: FormState, form: FormData): Promise<FormState> {
  const res = await resetPassword(
    String(form.get("token") ?? ""),
    String(form.get("password") ?? ""),
    await clientIpHash(),
  );
  if (!res.ok) return { error: res.error, fields: res.fields };
  redirect("/connexion?reinitialise=1");
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session) await audit({ action: "auth.logout", actorId: session.userId });
  await destroyCurrentSession();
  redirect("/connexion");
}

export async function acceptInvitationAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const ipHash = await clientIpHash();
  const session = await getSession();
  const res = await acceptInvitation(
    token,
    session
      ? { currentUser: { id: session.user.id, email: session.user.email } }
      : {
          newAccount: {
            name: String(form.get("name") ?? ""),
            password: String(form.get("password") ?? ""),
          },
        },
    ipHash,
  );
  if (!res.ok)
    return {
      error: res.error,
      fields: res.fields,
      values: { name: String(form.get("name") ?? "") },
    };
  if (session) {
    await db.session.update({
      where: { id: session.id },
      data: { activeOrgId: res.organizationId },
    });
  } else {
    const { token: sessionToken, expiresAt } = await createSessionRecord({
      userId: res.userId,
      mfaVerified: false,
      ipHash,
      userAgent: await userAgent(),
      activeOrgId: res.organizationId,
    });
    await setSessionCookie(sessionToken, expiresAt);
  }
  redirect("/app");
}
