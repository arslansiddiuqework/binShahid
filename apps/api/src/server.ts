import { connectMongo, mongoReady } from "./config/db.ts";
import { parseEnv } from "./config/env.ts";
import { createLogger } from "./config/logger.ts";
import { connectRedis, redisReady } from "./config/redis.ts";
import { createApp } from "./app.ts";

const env = parseEnv();
const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV === "development");

async function main() {
  await connectMongo(env.MONGO_URI, logger);
  const redis = await connectRedis(env.REDIS_URL, logger);
  const app = createApp({ env, logger, redis, checks: { mongo: mongoReady, redis: redisReady(redis) } });
  const server = app.listen(env.API_PORT, () => logger.info(`api listening on :${env.API_PORT}/v1`));

  const shutdown = (signal: string) => {
    logger.info({ signal }, "shutting down");
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, "api failed to start");
  process.exit(1);
});
