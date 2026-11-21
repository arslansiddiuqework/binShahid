import type { RequestHandler } from "express";
import type { z } from "zod";

interface Schemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

export interface Validated {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** zod-parsed input. Controllers must read from here, never from raw req.body/query. */
      validated: Validated;
    }
  }
}

/**
 * Validates body/query/params with shared zod schemas (CLAUDE.md: "only zod-parsed values").
 * Parsed values go to `req.validated` because `req.query` is read-only in Express 5.
 * ZodErrors are turned into 400 responses by the error handler.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    req.validated = {
      ...(schemas.body ? { body: schemas.body.parse(req.body) } : {}),
      ...(schemas.query ? { query: schemas.query.parse(req.query) } : {}),
      ...(schemas.params ? { params: schemas.params.parse(req.params) } : {}),
    };
    next();
  };
}

/** Typed accessor for controllers. */
export function validated<T>(value: unknown): T {
  return value as T;
}
