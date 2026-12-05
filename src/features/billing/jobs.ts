import "server-only";
import { registerHandler } from "@/server/jobs/handlers";
import { QUEUES } from "@/server/jobs/queue";
import { logger } from "@/server/logger";
import { runDunning } from "./dunning-job";

registerHandler(QUEUES.dunning, async () => {
  logger.info(await runDunning(), "relances d'impayés");
});
