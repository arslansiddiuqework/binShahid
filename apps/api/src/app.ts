import { randomUUID } from "node:crypto";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import type { Env } from "./config/env.ts";
import type { RedisClient } from "./config/redis.ts";
import { requireAdmin } from "./middleware/auth.ts";
import { csrfProtection } from "./middleware/csrf.ts";
import { rateLimiter } from "./middleware/rate-limit.ts";
import { requireCustomer } from "./middleware/customer.ts";
import { adminSession, customerSession } from "./middleware/session.ts";
import { createMockAdapters, type Adapters } from "./adapters/index.ts";
import { noCache, type Cache } from "./lib/cache.ts";
import { adminsRoutes } from "./modules/admins/admins.routes.ts";
import { auditRoutes } from "./modules/audit/audit.routes.ts";
import { createFaqsService } from "./modules/faqs/faqs.service.ts";
import { createStoriesService } from "./modules/stories/stories.service.ts";
import { storiesAdminRoutes, storiesPublicRoutes } from "./modules/stories/stories.routes.ts";
import { createContentService } from "./modules/content/content.service.ts";
import { createChatService, memoryBudgetCounter, redisBudgetCounter, type BudgetCounter } from "./modules/chat/chat.service.ts";
import { chatAdminRoutes, chatPublicRoutes } from "./modules/chat/chat.routes.ts";
import { contentAdminRoutes, contentPublicRoutes } from "./modules/content/content.routes.ts";
import { faqsAdminRoutes, faqsPublicRoutes } from "./modules/faqs/faqs.routes.ts";
import { createMediaService } from "./modules/media/media.service.ts";
import { createMemoryNotifier, type Notifier } from "./lib/notify.ts";
import { catalogueRoutes } from "./modules/catalogue/catalogue.routes.ts";
import { catalogueAdminRoutes } from "./modules/catalogue/catalogue.admin.routes.ts";
import { createCatalogueService } from "./modules/catalogue/catalogue.service.ts";
import { createLeadsService } from "./modules/leads/leads.service.ts";
import { createRfqsService } from "./modules/rfqs/rfqs.service.ts";
import { createServiceRequestsService } from "./modules/service-requests/service-requests.service.ts";
import { customersAdminRoutes } from "./modules/customers/customers.admin.routes.ts";
import { createCustomersService } from "./modules/customers/customers.service.ts";
import { portalAuthRoutes } from "./modules/customers/portal-auth.routes.ts";
import { portalRoutes } from "./modules/customers/portal.routes.ts";
import { adminSubmissionRoutes, formBody, publicSubmissionRoutes, turnstileFromBody } from "./modules/submissions.routes.ts";
import { mediaRoutes } from "./modules/media/media.routes.ts";
import { defaultSettings } from "./modules/settings/settings.defaults.ts";
import { createSettingsService, type SettingsService } from "./modules/settings/settings.service.ts";
import { settingsAdminRoutes, settingsPublicRoutes } from "./modules/settings/settings.routes.ts";
import { authRoutes } from "./modules/auth/auth.routes.ts";
import { createAuthService } from "./modules/auth/auth.service.ts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.ts";
import { rejectOperatorKeys } from "./middleware/reject-operator-keys.ts";
import { healthRouter, type ReadinessCheck } from "./modules/health/health.routes.ts";
import { buildOpenApiDocument } from "./openapi/registry.ts";

export { API_VERSION } from "./version.ts";

/** Development-only TOTP key (32 zero bytes). Production requires TOTP_ENCRYPTION_KEY (env.ts). */
const DEV_TOTP_KEY = Buffer.alloc(32).toString("base64");

export interface AppDeps {
  env: Env;
  logger: Logger;
  checks?: Record<string, ReadinessCheck>;
  /** Sessions and rate limits use Redis when given; otherwise in-memory (unit tests). */
  redis?: RedisClient;
  cache?: Cache;
  adapters?: Adapters;
  settings?: SettingsService;
  /** Queues emails (BullMQ in production; in-memory in tests). */
  notifier?: Notifier;
  /** AI monthly spend counter (Redis when given). */
  budget?: BudgetCounter;
}

/**
 * Builds the Express app without listening, so tests can drive it with Supertest (T0.12).
 * Order: request id + logging → security headers → CORS → body parsing → operator-key guard
 * → /v1 routes → 404 → error handler.
 */
export function createApp({ env, logger, checks = {}, redis, cache = noCache, adapters = createMockAdapters(), settings, notifier = createMemoryNotifier(), budget }: AppDeps): Express {
  const settingsService = settings ?? createSettingsService(cache, defaultSettings(env));
  const mediaService = createMediaService(adapters.storage);
  const catalogue = createCatalogueService(cache);
  const shared = { storage: adapters.storage, notifier, settings: settingsService, catalogue, fallbackRecipients: env.NOTIFY_EMAILS };
  const enquiries = createServiceRequestsService(shared);
  const faqs = createFaqsService(cache);
  const stories = createStoriesService(cache, adapters.storage);
  const content = createContentService(cache);
  const rfqs = createRfqsService(shared);
  const customers = createCustomersService({ notifier, webUrl: env.WEB_URL });
  const leads = createLeadsService({ notifier, settings: settingsService, crm: adapters.crm, fallbackRecipients: env.NOTIFY_EMAILS });
  const chat = createChatService({ ai: adapters.ai, settings: settingsService, faqs, leads, budget: budget ?? (redis ? redisBudgetCounter(redis) : memoryBudgetCounter()), logger });
  const app = express();
  app.disable("x-powered-by");
  if (env.NODE_ENV === "production") app.set("trust proxy", 1); // behind Caddy

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const incoming = req.headers["x-request-id"];
        const id = typeof incoming === "string" && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID();
        res.setHeader("x-request-id", id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === "/v1/health" },
    }),
  );
  app.use(helmet());
  app.use(
    cors({
      // Only the web and admin origins may call the API with cookies (docs/08-SECURITY-CHECKLIST.md).
      origin: (origin, cb) => cb(null, !origin || env.CORS_ORIGINS.includes(origin)),
      credentials: true,
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(rejectOperatorKeys);

  const v1 = express.Router();
  v1.use(healthRouter(checks));
  v1.get("/openapi.json", (_req, res) => {
    res.json(buildOpenApiDocument());
  });
  // /v1/admin/*: session → CSRF → public auth routes → requireAdmin → role-checked routes.
  const authService = createAuthService({ totpKey: env.TOTP_ENCRYPTION_KEY ?? DEV_TOTP_KEY });
  const auth = authRoutes(authService, env.ADMIN_SESSION_COOKIE, rateLimiter("login", redis), rateLimiter("loginAccount", redis), { totpRequired: env.ADMIN_2FA_REQUIRED });
  const admin = express.Router();
  admin.use(adminSession(env, redis));
  admin.use(csrfProtection);
  admin.use(auth.publicRouter);
  admin.use(requireAdmin(authService.findActive, env.ADMIN_SESSION_COOKIE, { totpRequired: env.ADMIN_2FA_REQUIRED }));
  admin.use(auth.privateRouter);
  admin.use(adminsRoutes());
  admin.use(settingsAdminRoutes(settingsService));
  admin.use(mediaRoutes(mediaService));
  admin.use(adminSubmissionRoutes({ enquiries, rfqs, leads }));
  admin.use(catalogueAdminRoutes(catalogue));
  admin.use(customersAdminRoutes(customers));
  admin.use(auditRoutes());
  admin.use(faqsAdminRoutes(faqs));
  admin.use(storiesAdminRoutes(stories));
  admin.use(contentAdminRoutes(content));
  admin.use(chatAdminRoutes(chat));
  v1.use("/admin", admin);

  // /v1/portal/*: customer session → CSRF → sign-in routes → requireCustomer → own data only (CUST-03).
  const portal = express.Router();
  portal.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  portal.use(customerSession(env, redis));
  portal.use(csrfProtection);
  portal.use(
    portalAuthRoutes({
      service: customers,
      google: adapters.google,
      cookieName: env.CUSTOMER_SESSION_COOKIE,
      apiUrl: env.API_URL,
      webUrl: env.WEB_URL,
      turnstile: turnstileFromBody(env.TURNSTILE_SECRET_KEY),
      limits: {
        login: rateLimiter("customerLogin", redis),
        loginAccount: rateLimiter("customerLoginAccount", redis),
        account: rateLimiter("customerAccount", redis),
        accountEmail: rateLimiter("customerEmail", redis),
      },
      logger,
    }),
  );
  portal.use(requireCustomer(customers.findForSession));
  portal.use(portalRoutes({ service: customers, catalogue, rfqs, formsLimiter: rateLimiter("forms", redis), formBody: formBody(env.TURNSTILE_SECRET_KEY) }));
  v1.use("/portal", portal);

  // /v1/public/*: no session; read-only published data.
  const pub = express.Router();
  pub.use(settingsPublicRoutes(settingsService));
  pub.use(catalogueRoutes(catalogue));
  pub.use(faqsPublicRoutes(faqs));
  pub.use(storiesPublicRoutes(stories));
  pub.use(contentPublicRoutes(content));
  pub.use(chatPublicRoutes(chat, { limiter: rateLimiter("chat", redis), turnstileSecret: env.TURNSTILE_SECRET_KEY }));
  pub.use(
    publicSubmissionRoutes({
      enquiries,
      rfqs,
      leads,
      turnstileSecret: env.TURNSTILE_SECRET_KEY,
      formsLimiter: rateLimiter("forms", redis),
      chatLimiter: rateLimiter("chat", redis),
    }),
  );
  v1.use("/public", pub);

  app.use("/v1", v1);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
