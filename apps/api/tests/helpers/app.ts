import { parseEnv } from "../../src/config/env.ts";
import { createLogger } from "../../src/config/logger.ts";
import { createApp, type AppDeps } from "../../src/app.ts";

/** App with test env and a silent logger. */
export function testApp(overrides: Partial<AppDeps> = {}) {
  const env = parseEnv({ NODE_ENV: "test", CORS_ORIGINS: "http://localhost:3000,http://localhost:5173" });
  return createApp({ env, logger: createLogger("silent"), ...overrides });
}
