import { writeFileSync } from "node:fs";
import { Worker } from "bullmq";
import { connectMongo } from "./config/db.ts";
import { parseEnv } from "./config/env.ts";
import { createLogger } from "./config/logger.ts";
import { bullConnection } from "./jobs/queues.ts";
import { PROCESSORS } from "./jobs/processors/index.ts";
import { createEmailProcessor } from "./jobs/processors/email.ts";
import { createAdapters } from "./adapters/index.ts";

/** Worker entrypoint (separate `worker` container, ADR-008). */
export const HEARTBEAT_FILE = process.env.WORKER_HEARTBEAT_FILE ?? "/tmp/worker-heartbeat";
const env = parseEnv();
const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV === "development").child({ service: "worker" });

async function main() {
  await connectMongo(env.MONGO_URI, logger);
  const connection = bullConnection(env.REDIS_URL);
  const adapters = createAdapters(env);
  const processors = { ...PROCESSORS, email: createEmailProcessor(adapters.email) };
  const workers = Object.entries(processors).map(([queue, processor]) => {
    const worker = new Worker(queue, (job) => processor(job, logger), { connection, concurrency: 5 });
    worker.on("failed", (job, err) => logger.error({ queue, jobId: job?.id, attempts: job?.attemptsMade, err }, "job failed"));
    return worker;
  });
  logger.info({ queues: Object.keys(processors) }, "worker started");

  // Heartbeat for the container healthcheck (docker/worker-healthcheck.mjs): refreshed every 15 s
  // while every worker is running.
  const beat = () => {
    if (workers.every((w) => w.isRunning())) writeFileSync(HEARTBEAT_FILE, String(Date.now()));
  };
  beat();
  const heartbeat = setInterval(beat, 15_000);

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "worker shutting down");
    clearInterval(heartbeat);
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
