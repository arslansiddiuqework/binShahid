import type { Job } from "bullmq";
import type { Logger } from "pino";
import type { QueueName } from "../queues.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Processor = (job: Job<any>, logger: Logger) => Promise<unknown>;

/**
 * Sample processor proving the pipeline (T0.13). Real processors (email, PDF, webhook …) are
 * added by their tasks. Payloads must not contain card data or secrets.
 */
export const notifyProcessor: Processor = async (job, logger) => {
  logger.info({ jobId: job.id, name: job.name }, "notify job processed");
  return { processedAt: new Date().toISOString() };
};

export const PROCESSORS: Partial<Record<QueueName, Processor>> = {
  notify: notifyProcessor,
};
