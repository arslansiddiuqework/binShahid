import { createClient, type RedisClientType } from "redis";
import type { Logger } from "pino";

export type RedisClient = RedisClientType;

/**
 * node-redis client for sessions, cache and rate limits (ADR-010). BullMQ uses its own ioredis
 * connections (see jobs/queues.ts). Redis is never the source of truth for business data.
 */
export async function connectRedis(url: string, logger: Logger): Promise<RedisClient> {
  const client: RedisClient = createClient({ url });
  client.on("error", (err) => logger.error({ err }, "redis error"));
  await client.connect();
  logger.info("redis connected");
  return client;
}

export function redisReady(client: RedisClient | undefined): () => Promise<boolean> {
  return async () => (client?.isReady ? (await client.ping()) === "PONG" : false);
}
