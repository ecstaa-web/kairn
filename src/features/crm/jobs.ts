import "server-only";
import { registerHandler } from "@/server/jobs/handlers";
import { QUEUES } from "@/server/jobs/queue";
import { logger } from "@/server/logger";
import { runCrmSequence } from "./service";

registerHandler(QUEUES.crmSequence, async () => {
  logger.info(await runCrmSequence(), "séquence prospects");
});
