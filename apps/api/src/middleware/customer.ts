import type { RequestHandler } from "express";
import "express-session";
import { unauthorized } from "../lib/errors.ts";
import type { CustomerDoc } from "../modules/customers/customer.model.ts";
import type { GoogleProfile } from "../adapters/google/types.ts";

declare module "express-session" {
  interface SessionData {
    customerId?: string;
    customerVersion?: number;
    /** One Google sign-in attempt in progress. */
    googleAuth?: { state: string; nonce: string; codeVerifier: string; expiresAt: number };
    /** Verified by Google; sign-up details still to come. */
    googlePending?: { profile: GoogleProfile; expiresAt: number };
  }
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by requireCustomer. Portal routes must filter by this customer's id, never by client input. */
      customer?: CustomerDoc;
    }
  }
}

export type FindCustomer = (id: string, version: number) => Promise<CustomerDoc | null>;

/** Requires a customer session and re-checks the account on every request, so revoking takes effect at once. */
export function requireCustomer(find: FindCustomer): RequestHandler {
  return async (req, _res, next) => {
    const { customerId, customerVersion } = req.session;
    const customer = customerId ? await find(customerId, customerVersion ?? -1) : null;
    if (!customer) return next(unauthorized());
    req.customer = customer;
    next();
  };
}
