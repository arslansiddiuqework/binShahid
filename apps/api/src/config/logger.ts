import { pino, type Logger } from "pino";

/**
 * Structured JSON logs (pino). Sensitive fields are redacted: auth headers, cookies,
 * passwords, tokens, TOTP codes and anything card-like (PAY-08, SEC-05).
 */
export const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
  "*.password",
  "*.passwordHash",
  "*.token",
  "*.totp",
  "*.totpSecret",
  "*.cardNumber",
  "*.cvv",
];

export function createLogger(level: string, pretty = false): Logger {
  return pino({
    level,
    redact: { paths: REDACT_PATHS, censor: "[REDACTED]" },
    base: { service: "api" },
    ...(pretty ? { transport: { target: "pino-pretty", options: { colorize: true, singleLine: true } } } : {}),
  });
}
