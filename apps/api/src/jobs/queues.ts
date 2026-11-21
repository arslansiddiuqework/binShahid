import { Queue, type ConnectionOptions, type JobsOptions } from "bullmq";

/** BullMQ queues (ADR-008). All background work goes through these — never inline in a request. */
export const QUEUE_NAMES = ["email", "whatsapp", "pdf", "webhook", "notify", "crm"] as const;
export type QueueName = (typeof QUEUE_NAMES)[number];

/** Retries with exponential backoff; keep a short history for debugging. */
export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: "exponential", delay: 5_000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

export function bullConnection(redisUrl: string): ConnectionOptions {
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
  };
}

export type Queues = Record<QueueName, Queue>;

export function createQueues(connection: ConnectionOptions): Queues {
  return Object.fromEntries(
    QUEUE_NAMES.map((name) => [name, new Queue(name, { connection, defaultJobOptions: DEFAULT_JOB_OPTIONS })]),
  ) as Queues;
}

export async function closeQueues(queues: Queues): Promise<void> {
  await Promise.all(Object.values(queues).map((q) => q.close()));
}
