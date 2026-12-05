import "server-only";
import { PgBoss } from "pg-boss";
import { env } from "@/config/env";
import { logger } from "@/server/logger";

/** Noms des files : point unique de vérité. */
export const QUEUES = {
  email: "email.send",
  scanEvidence: "evidence.scan",
  weeklyDigest: "digest.weekly",
  reminders: "reminders.daily",
  dunning: "billing.dunning",
  crmSequence: "crm.sequence",
  commissions: "referral.commissions",
  maintenance: "maintenance.purge",
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

const globalForBoss = globalThis as unknown as { boss?: Promise<PgBoss> };

async function startBoss(): Promise<PgBoss> {
  const boss = new PgBoss({ connectionString: env().DATABASE_URL, schema: "pgboss" });
  boss.on("error", (err: Error) => logger.error({ err: err.message }, "pg-boss error"));
  await boss.start();
  for (const name of Object.values(QUEUES)) await boss.createQueue(name);
  return boss;
}

export function getBoss(): Promise<PgBoss> {
  globalForBoss.boss ??= startBoss();
  return globalForBoss.boss;
}

/** Met une tâche en file. En test, l'envoi est journalisé mais pas exécuté. */
export async function enqueue(
  name: QueueName,
  data: object,
  options?: { singletonKey?: string; startAfter?: Date },
) {
  if (process.env.NODE_ENV === "test" || process.env.KAIRN_DISABLE_JOBS === "true") {
    logger.debug({ name }, "job skipped (test)");
    return null;
  }
  const boss = await getBoss();
  return boss.send(name, data, options ?? {});
}
