import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/config/env";
import { logger } from "@/server/logger";
import { db } from "@/server/db";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** En-têtes List-Unsubscribe pour les emails marketing. */
  unsubscribeUrl?: string;
  marketing?: boolean;
};

let transporter: Transporter | undefined;

/** Envoie un email via le transport configuré. Respecte la liste de suppression (désinscriptions). */
export async function deliverEmail(
  email: OutgoingEmail,
): Promise<"sent" | "suppressed" | "logged"> {
  const e = env();
  const to = email.to.trim().toLowerCase();
  if (email.marketing && (await db.emailSuppression.findUnique({ where: { email: to } })))
    return "suppressed";
  const headers: Record<string, string> = {};
  if (email.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${email.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  if (e.EMAIL_TRANSPORT === "log") {
    logger.info({ subject: email.subject }, "email (transport log, non envoyé)");
    return "logged";
  }
  if (e.EMAIL_TRANSPORT === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: e.EMAIL_FROM,
        to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers,
      }),
    });
    if (!res.ok) throw new Error(`Resend a répondu ${res.status}`);
    return "sent";
  }
  transporter ??= nodemailer.createTransport(e.SMTP_URL);
  await transporter.sendMail({
    from: e.EMAIL_FROM,
    to,
    subject: email.subject,
    html: email.html,
    text: email.text,
    headers,
  });
  return "sent";
}
