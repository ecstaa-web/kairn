import "server-only";
import { db } from "@/server/db";
import { env } from "@/config/env";
import { audit } from "@/server/audit-log";
import { enqueue, QUEUES } from "@/server/jobs/queue";
import { renderEmail } from "@/server/email/render";
import { PaymentEmail, SuspendedEmail } from "@/server/email/templates/payment";
import { dunningDecision, DUNNING_STEPS } from "./dunning";

const SUBJECT: Record<number, string> = {
  1: "Le paiement de votre abonnement Kairn n'est pas passé",
  2: "Rappel : moyen de paiement à mettre à jour",
  3: "Dernier rappel avant le passage en lecture seule",
};

async function owners(organizationId: string) {
  const members = await db.membership.findMany({
    where: { organizationId, role: "CLIENT_OWNER" },
    select: { user: { select: { email: true } } },
  });
  return members.map((m) => m.user.email);
}

/**
 * Passe quotidienne sur les abonnements impayés : relances au calendrier, puis suspension douce.
 * Chaque étape est réservée par une mise à jour conditionnelle avant l'envoi : deux workers
 * concurrents ne peuvent pas envoyer deux fois la même relance.
 */
export async function runDunning(now = new Date()) {
  const late = await db.subscription.findMany({
    where: { status: "PAST_DUE", pastDueSince: { not: null } },
    include: { organization: { select: { id: true, name: true, status: true } } },
  });
  const url = `${env().APP_URL}/app/abonnement`;
  const summary = { reminders: 0, suspended: 0 };
  for (const sub of late) {
    const decision = dunningDecision({
      pastDueSince: sub.pastDueSince!,
      step: sub.dunningStep,
      now,
    });
    if (decision.sendStep) {
      const claimed = await db.subscription.updateMany({
        where: { id: sub.id, dunningStep: { lt: decision.sendStep } },
        data: { dunningStep: decision.sendStep },
      });
      if (claimed.count === 1) {
        const step = decision.sendStep as 1 | 2 | 3;
        const { html, text } = await renderEmail(
          PaymentEmail({ step, org: sub.organization.name, url }),
        );
        for (const to of await owners(sub.organizationId))
          await enqueue(QUEUES.email, { to, subject: SUBJECT[step], html, text });
        await audit({
          action: "billing.dunning_reminder",
          organizationId: sub.organizationId,
          metadata: { step, template: DUNNING_STEPS[step - 1]!.template },
        });
        summary.reminders += 1;
      }
    }
    if (decision.suspend && sub.organization.status !== "SUSPENDED") {
      const res = await db.organization.updateMany({
        where: { id: sub.organizationId, status: { not: "SUSPENDED" } },
        data: { status: "SUSPENDED", readOnlySince: now },
      });
      if (res.count === 1) {
        const { html, text } = await renderEmail(
          SuspendedEmail({ org: sub.organization.name, url }),
        );
        for (const to of await owners(sub.organizationId))
          await enqueue(QUEUES.email, {
            to,
            subject: "Votre espace Kairn est en lecture seule",
            html,
            text,
          });
        await db.notification.create({
          data: {
            organizationId: sub.organizationId,
            kind: "billing",
            title: "Espace en lecture seule",
            body: "Le paiement de l'abonnement est en attente depuis 14 jours. Régularisez pour reprendre la main.",
            href: "/app/abonnement",
          },
        });
        await audit({ action: "billing.suspended", organizationId: sub.organizationId });
        summary.suspended += 1;
      }
    }
  }
  return summary;
}
