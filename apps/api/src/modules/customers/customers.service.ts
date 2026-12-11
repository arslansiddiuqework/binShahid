import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import { trusted } from "mongoose";
import type { CustomerGoogleCompleteInput, CustomerProfileInput, CustomerRegisterInput, CustomerStatus } from "@binshahid/shared/schemas";
import type { GoogleProfile } from "../../adapters/google/types.ts";
import { customerExistingAccount, customerPasswordReset, customerVerifyEmail } from "../../lib/email-templates.ts";
import { AppError, badRequest, forbidden, notFound, unauthorized } from "../../lib/errors.ts";
import type { Notifier } from "../../lib/notify.ts";
import { pageOf, toSkip } from "../../lib/pagination.ts";
import { recordAudit } from "../audit/audit.service.ts";
import { equaliseTiming, hashPassword } from "../auth/auth.service.ts";
import { listFilter } from "../common/listing.ts";
import { CustomerModel, type CustomerDoc } from "./customer.model.ts";

const INVALID = "Email or password is incorrect";
const LINK_EXPIRED = "This link is invalid or has expired";
const HOUR = 60 * 60 * 1000;

const sha256 = (token: string) => createHash("sha256").update(token).digest("hex");
/** A 256-bit one-time token; only its hash is stored. */
function oneTimeToken(ttlMs: number) {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) };
}
const isDuplicate = (err: unknown) => (err as { code?: number }).code === 11000;

/** Customer accounts (CUST-03, SEC-01): registration, email verification, login, Google, password reset. */
export function createCustomersService({ notifier, webUrl }: { notifier: Notifier; webUrl: string }) {
  const base = webUrl.replace(/\/$/, "");
  // Tokens go in the URL fragment, which browsers never send to servers, logs or analytics.
  const link = (path: string, token: string) => `${base}${path}#token=${token}`;

  async function sendVerification(c: { email: string; firstName: string }, token: string) {
    await notifier.email(customerVerifyEmail(c.email, c.firstName, link("/verify-email", token)), { event: "customer.account" });
  }

  return {
    /**
     * Never reveals whether an email is registered: a verified account gets a "you already have an account"
     * email; an unverified one is replaced by the newest sign-up, and older links stop working.
     */
    async register(input: CustomerRegisterInput): Promise<void> {
      const { password, terms: _terms, email, ...profile } = input;
      const passwordHash = await hashPassword(password);
      const existing = await CustomerModel.findOne({ email });
      if (existing?.emailVerifiedAt) {
        await notifier.email(customerExistingAccount(email, existing.firstName, `${base}/login`, `${base}/forgot-password`), { event: "customer.account" });
        return;
      }
      if (existing && existing.status !== "active") return;
      const t = oneTimeToken(24 * HOUR);
      const fields = { ...profile, passwordHash, termsAcceptedAt: new Date(), verifyTokenHash: t.hash, verifyExpiresAt: t.expiresAt };
      if (existing) await CustomerModel.updateOne({ _id: existing._id }, { $set: fields, $unset: { resetTokenHash: 1, resetExpiresAt: 1 } });
      else {
        try {
          await CustomerModel.create({ ...fields, email });
        } catch (err) {
          // Two sign-ups at the same moment: the other one already sent the email.
          if (isDuplicate(err)) return;
          throw err;
        }
      }
      await sendVerification({ email, firstName: profile.firstName }, t.token);
    },

    async resendVerification(email: string): Promise<void> {
      const c = await CustomerModel.findOne({ email, status: "active" });
      if (!c || c.emailVerifiedAt) return;
      const t = oneTimeToken(24 * HOUR);
      await CustomerModel.updateOne({ _id: c._id }, { $set: { verifyTokenHash: t.hash, verifyExpiresAt: t.expiresAt } });
      await sendVerification(c, t.token);
    },

    async verifyEmail(token: string): Promise<CustomerDoc> {
      const c = await CustomerModel.findOneAndUpdate(
        { verifyTokenHash: sha256(token), verifyExpiresAt: trusted({ $gt: new Date() }), status: "active" },
        { $set: { emailVerifiedAt: new Date(), lastLoginAt: new Date() }, $unset: { verifyTokenHash: 1, verifyExpiresAt: 1 } },
        { returnDocument: "after" },
      );
      if (!c) throw badRequest(LINK_EXPIRED);
      return c;
    },

    async login(email: string, password: string): Promise<CustomerDoc> {
      const c = await CustomerModel.findOne({ email }).select("+passwordHash");
      if (!c?.passwordHash) {
        await equaliseTiming(password);
        throw unauthorized(INVALID);
      }
      const ok = await argon2.verify(c.passwordHash, password).catch(() => false);
      if (!ok || c.status !== "active") throw unauthorized(INVALID);
      if (!c.emailVerifiedAt) throw new AppError(403, "email_not_verified", "Verify your email address first");
      c.lastLoginAt = new Date();
      await c.save();
      return c;
    },

    async forgotPassword(email: string): Promise<void> {
      const c = await CustomerModel.findOne({ email, status: "active" });
      if (!c) return;
      const t = oneTimeToken(HOUR);
      await CustomerModel.updateOne({ _id: c._id }, { $set: { resetTokenHash: t.hash, resetExpiresAt: t.expiresAt } });
      await notifier.email(customerPasswordReset(c.email, c.firstName, link("/reset-password", t.token)), { event: "customer.account" });
    },

    /** Opening the emailed link also proves the address, so it counts as verification. Signs out every session. */
    async resetPassword(token: string, password: string): Promise<void> {
      const passwordHash = await hashPassword(password);
      const c = await CustomerModel.findOneAndUpdate(
        { resetTokenHash: sha256(token), resetExpiresAt: trusted({ $gt: new Date() }), status: "active" },
        { $set: { passwordHash }, $inc: { sessionVersion: 1 }, $unset: { resetTokenHash: 1, resetExpiresAt: 1, verifyTokenHash: 1, verifyExpiresAt: 1 } },
        { returnDocument: "after" },
      );
      if (!c) throw badRequest(LINK_EXPIRED);
      if (!c.emailVerifiedAt) await CustomerModel.updateOne({ _id: c._id }, { $set: { emailVerifiedAt: new Date() } });
    },

    /** Returns the customer to sign in, or null when this Google account still has to complete sign-up. */
    async loginWithGoogle(profile: GoogleProfile): Promise<CustomerDoc | null> {
      if (!profile.emailVerified) throw forbidden("Google hasn't verified this email address");
      const now = new Date();
      let c = await CustomerModel.findOne({ googleSub: profile.sub });
      if (!c) {
        const byEmail = await CustomerModel.findOne({ email: profile.email }).select("+googleSub");
        if (!byEmail) return null;
        if (byEmail.googleSub) throw forbidden("This email is linked to another Google account");
        if (byEmail.status !== "active") throw forbidden("This account is inactive");
        // An unverified account may have been made by someone else using this address: drop its password and links.
        const takeover = byEmail.emailVerifiedAt
          ? { $set: { googleSub: profile.sub } }
          : { $set: { googleSub: profile.sub, emailVerifiedAt: now }, $inc: { sessionVersion: 1 }, $unset: { passwordHash: 1, verifyTokenHash: 1, verifyExpiresAt: 1, resetTokenHash: 1, resetExpiresAt: 1 } };
        c = await CustomerModel.findByIdAndUpdate(byEmail._id, takeover, { returnDocument: "after" });
      }
      if (!c || c.status !== "active") throw forbidden("This account is inactive");
      c.lastLoginAt = now;
      await c.save();
      return c;
    },

    async registerWithGoogle(profile: GoogleProfile, input: CustomerGoogleCompleteInput): Promise<CustomerDoc> {
      const already = await this.loginWithGoogle(profile);
      if (already) return already;
      const { terms: _terms, ...fields } = input;
      const now = new Date();
      return CustomerModel.create({ ...fields, email: profile.email, googleSub: profile.sub, emailVerifiedAt: now, termsAcceptedAt: now, lastLoginAt: now });
    },

    /** The signed-in customer, if the account is still active and the session hasn't been revoked. */
    async findForSession(id: string, version: number): Promise<CustomerDoc | null> {
      const c = await CustomerModel.findById(id);
      return c && c.status === "active" && c.emailVerifiedAt && c.sessionVersion === version ? c : null;
    },

    async updateProfile(id: string, input: CustomerProfileInput): Promise<CustomerDoc> {
      const c = await CustomerModel.findByIdAndUpdate(id, { $set: input }, { returnDocument: "after", runValidators: true });
      if (!c) throw notFound("Customer not found");
      return c;
    },

    /* ---------- admin ---------- */

    async list(q: { page: number; limit: number; status?: string; country?: string; q?: string }) {
      const filter = listFilter(q, ["firstName", "lastName", "email", "phone"]);
      const [items, total] = await Promise.all([CustomerModel.find(filter).sort({ createdAt: -1 }).skip(toSkip(q).skip).limit(q.limit), CustomerModel.countDocuments(filter)]);
      return pageOf(items.map((d) => d.toJSON()), total, q);
    },

    async setStatus(id: string, status: CustomerStatus, adminId: string) {
      const before = await CustomerModel.findById(id);
      if (!before) throw notFound("Customer not found");
      const c = await CustomerModel.findByIdAndUpdate(id, { $set: { status }, ...(status === "inactive" ? { $inc: { sessionVersion: 1 } } : {}) }, { returnDocument: "after" });
      if (!c) throw notFound("Customer not found");
      if (before.status !== status) await recordAudit({ actor: adminId, entity: "customer", entityId: id, action: "status_change", diff: { status: { from: before.status, to: status } } });
      return c.toJSON();
    },
  };
}

export type CustomersService = ReturnType<typeof createCustomersService>;
