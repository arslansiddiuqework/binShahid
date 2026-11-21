import { Worker } from "bullmq";
import { connectMongo } from "./config/db.ts";
import { parseEnv } from "./config/env.ts";
import { createLogger } from "./config/logger.ts";
import { bullConnection } from "./jobs/queues.ts";
import { PROCESSORS } from "./jobs/processors/index.ts";

/** Worker entrypoint (separate `worker` container, ADR-008). */
const env = parseEnv();
const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV === "development").child({ service: "worker" });

async function main() {
  await connectMongo(env.MONGO_URI, logger);
  const connection = bullConnection(env.REDIS_URL);
  const workers = Object.entries(PROCESSORS).map(([queue, processor]) => {
    const worker = new Worker(queue, (job) => processor(job, logger), { connection, concurrency: 5 });
    worker.on("failed", (job, err) => logger.error({ queue, jobId: job?.id, attempts: job?.attemptsMade, err }, "job failed"));
    return worker;
  });
  logger.info({ queues: Object.keys(PROCESSORS) }, "worker started");

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "worker shutting down");
    await Promise.all(workers.map((w) => w.close()));
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, "worker failed to start");
  process.exit(1);
});
