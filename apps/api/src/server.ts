import { connectMongo, mongoReady } from "./config/db.ts";
import { parseEnv } from "./config/env.ts";
import { createLogger } from "./config/logger.ts";
import { connectRedis, redisReady } from "./config/redis.ts";
import { createApp } from "./app.ts";
import { createAdapters } from "./adapters/index.ts";
import { createCache } from "./lib/cache.ts";
import { createQueueNotifier } from "./lib/notify.ts";
import { bullConnection, closeQueues, createQueues } from "./jobs/queues.ts";
import { createCatalogueService } from "./modules/catalogue/catalogue.service.ts";
import { defaultSettings } from "./modules/settings/settings.defaults.ts";
import { createSettingsService } from "./modules/settings/settings.service.ts";

const env = parseEnv();
const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV === "development");

async function main() {
  await connectMongo(env.MONGO_URI, logger);
  const redis = await connectRedis(env.REDIS_URL, logger);
  const adapters = createAdapters(env);
  if (env.NODE_ENV === "development") {
    await adapters.storage.ensureBucket?.().catch((err: unknown) => logger.warn({ err }, "could not create storage bucket"));
  }
  const cache = createCache(redis);
  const settings = createSettingsService(cache, defaultSettings(env));
  const created = await settings.ensureDefaults();
  if (created.length) logger.info({ created }, "settings defaults written");
  await createCatalogueService(cache).ensureCategories();
  const queues = createQueues(bullConnection(env.REDIS_URL));
  const app = createApp({
    notifier: createQueueNotifier(queues.email),
    env,
    logger,
    redis,
    cache,
    settings,
    adapters,
    checks: { mongo: mongoReady, redis: redisReady(redis) },
  });
  const server = app.listen(env.API_PORT, () => logger.info(`api listening on :${env.API_PORT}/v1`));

  const shutdown = (signal: string) => {
    logger.info({ signal }, "shutting down");
    server.close(() => void closeQueues(queues).finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, "api failed to start");
  process.exit(1);
});
