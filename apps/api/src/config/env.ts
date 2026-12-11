import { z } from "zod";

/**
 * Environment variables, validated once at startup (T0.10). Never log values — only names.
 * Secrets have no defaults in production; development/test get safe local defaults.
 */
const csv = z
  .string()
  .default("")
  .transform((s) => s.split(",").map((v) => v.trim()).filter(Boolean));

const bool = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_URL: z.url().default("http://localhost:4000"),
  WEB_URL: z.url().default("http://localhost:3000"),
  ADMIN_URL: z.url().default("http://localhost:5173"),
  CORS_ORIGINS: csv,
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  MONGO_URI: z.string().min(1).default("mongodb://localhost:27017/binshahid?replicaSet=rs0&directConnection=true"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  SESSION_SECRET: z.string().min(32).optional(),
  CSRF_SECRET: z.string().min(16).optional(),
  TOTP_ENCRYPTION_KEY: z.string().optional(),
  CUSTOMER_PORTAL_ENABLED: bool,
  ADMIN_SESSION_COOKIE: z.string().default("bst_admin"),
  /**
   * 2FA for super_admin and accounts (SEC-02). Local development may set "false" to sign in with a
   * password only; production refuses to start with it off.
   */
  ADMIN_2FA_REQUIRED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  /** Fallback team recipients when notification-settings has none (Q-05). */
  NOTIFY_EMAILS: csv,
  /** Required in production: without it every public form and chat spam check would pass. */
  TURNSTILE_SECRET_KEY: z.string().optional(),
  /** "Continue with Google" for customers; hidden when either is empty. */
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  CUSTOMER_SESSION_COOKIE: z.string().default("bst_customer"),

  // Adapters (T0.07) — every third party sits behind an interface with a mock.
  PAYMENT_PROVIDER: z.enum(["mock"]).default("mock"),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),
  EMAIL_PROVIDER: z.enum(["smtp", "resend", "mock"]).default("smtp"),
  SMTP_HOST: z.string().default("localhost"),
  SMTP_PORT: z.coerce.number().int().default(1025),
  EMAIL_FROM: z.string().default("BinShahid Nexus <no-reply@binshahidnexus.com>"),
  RESEND_API_KEY: z.string().optional(),
  WHATSAPP_PROVIDER: z.enum(["mock", "cloud_api"]).default("mock"),
  CRM_PROVIDER: z.enum(["none", "mock"]).default("none"),
  /** AI chat (T1.12). Model, budget and on/off switch live in the `ai-settings` admin setting. */
  AI_PROVIDER: z.enum(["claude", "mock"]).default("claude"),
  ANTHROPIC_API_KEY: z.string().optional(),
  STORAGE_PROVIDER: z.enum(["s3", "mock"]).default("s3"),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("binshahid-media"),
  S3_ACCESS_KEY_ID: z.string().default("rustfsadmin"),
  S3_SECRET_ACCESS_KEY: z.string().default("rustfsadmin"),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
});

export type Env = z.infer<typeof baseSchema> & { SESSION_SECRET: string; CSRF_SECRET: string };

const DEV_SECRET = "dev-only-session-secret-change-me-0123456789";

/** Parses env vars. Throws an error listing every invalid or missing variable name. */
export function parseEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = baseSchema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n  - ${names.join("\n  - ")}`);
  }
  const env = result.data;
  if (env.NODE_ENV === "production") {
    const missing = (["SESSION_SECRET", "CSRF_SECRET", "TOTP_ENCRYPTION_KEY", "TURNSTILE_SECRET_KEY"] as const).filter((k) => !env[k]);
    if (missing.length) throw new Error(`Missing required production secrets: ${missing.join(", ")}`);
    if (env.CORS_ORIGINS.length === 0) throw new Error("CORS_ORIGINS must be set in production");
    if (!env.ADMIN_2FA_REQUIRED) throw new Error("ADMIN_2FA_REQUIRED can't be false in production");
  }
  return {
    ...env,
    SESSION_SECRET: env.SESSION_SECRET ?? DEV_SECRET,
    CSRF_SECRET: env.CSRF_SECRET ?? DEV_SECRET,
    CORS_ORIGINS: env.CORS_ORIGINS.length ? env.CORS_ORIGINS : [env.WEB_URL, env.ADMIN_URL],
  };
}
