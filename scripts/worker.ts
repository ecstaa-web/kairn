import "dotenv/config";
import { getBoss, QUEUES } from "@/server/jobs/queue";
import { handlers } from "@/server/jobs/handlers";
import "@/server/jobs/register-all";
import { logger } from "@/server/logger";

/** Planification (heure de Paris) — les rappels et résumés ne s'envoient jamais la nuit. */
const SCHEDULES: [string, string][] = [
  [QUEUES.maintenance, "15 3 * * *"],
  [QUEUES.reminders, "30 8 * * 1-5"],
  [QUEUES.weeklyDigest, "0 8 * * 1"],
  [QUEUES.dunning, "0 10 * * *"],
  [QUEUES.crmSequence, "45 9 * * 1-5"],
  [QUEUES.commissions, "0 6 1 * *"],
];

async function main() {
  const boss = await getBoss();
  for (const [name, handler] of handlers) {
    await boss.work(name, { batchSize: 5 }, handler);
  }
  for (const [name, cron] of SCHEDULES) {
    await boss.schedule(name, cron, {}, { tz: "Europe/Paris" });
  }
  logger.info({ queues: [...handlers.keys()] }, "worker démarré");
  const stop = async () => {
    await boss.stop({ graceful: true });
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

main().catch((err: unknown) => {
  logger.fatal({ err: err instanceof Error ? err.message : String(err) }, "worker crash");
  process.exit(1);
});
