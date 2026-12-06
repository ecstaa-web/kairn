import "server-only";
import { env } from "@/config/env";
import { hmac, safeEqual } from "@/server/security/crypto";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";

const sig = (email: string) => hmac(`unsubscribe:${email}`).slice(0, 32);

/** Jeton de désinscription : email encodé + signature HMAC (pas de base de données à consulter). */
export function unsubscribeToken(email: string): string {
  const e = email.trim().toLowerCase();
  return `${Buffer.from(e).toString("base64url")}.${sig(e)}`;
}

export function unsubscribeUrl(email: string): string {
  return `${env().APP_URL}/desinscription?t=${unsubscribeToken(email)}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const [b64, s] = token.split(".");
  if (!b64 || !s) return null;
  let email: string;
  try {
    email = Buffer.from(b64, "base64url").toString("utf8");
  } catch {
    return null;
  }
  return safeEqual(sig(email), s) ? email : null;
}

/** Désinscrit une adresse de toute communication marketing (idempotent, journalisé). */
export async function unsubscribe(email: string, source: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.emailSuppression.upsert({
      where: { email },
      create: { email, reason: "unsubscribe" },
      update: {},
    });
    await tx.lead.updateMany({
      where: { email, unsubscribedAt: null },
      data: { unsubscribedAt: new Date(), marketingOptIn: false },
    });
    await tx.consent.create({
      data: { email, purpose: "marketing", version: "withdrawal", granted: false, source },
    });
    await audit({ action: "email.unsubscribe", targetType: "email", metadata: { source } }, tx);
  });
}
