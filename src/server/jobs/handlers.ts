import "server-only";
import type { Job } from "pg-boss";
import { z } from "zod";
import { deliverEmail } from "@/server/email/transport";
import { purgeRateLimits } from "@/server/security/rate-limit";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { QUEUES, type QueueName } from "@/server/jobs/queue";

const emailJob = z.object({
  to: z.email(),
  subject: z.string(),
  html: z.string(),
  text: z.string(),
  unsubscribeUrl: z.string().optional(),
  marketing: z.boolean().optional(),
});

type Handler = (jobs: Job<object>[]) => Promise<void>;

/** Registre des gestionnaires. Les modules métier y ajoutent les leurs (voir registerHandler). */
export const handlers = new Map<QueueName, Handler>();

export function registerHandler(name: QueueName, handler: Handler) {
  handlers.set(name, handler);
}

registerHandler(QUEUES.email, async (jobs) => {
  for (const job of jobs) await deliverEmail(emailJob.parse(job.data));
});

registerHandler(QUEUES.maintenance, async () => {
  const purged = await purgeRateLimits();
  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  logger.info({ purged, sessions: sessions.count }, "maintenance done");
});
