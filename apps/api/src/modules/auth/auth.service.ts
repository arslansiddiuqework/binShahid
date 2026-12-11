import argon2 from "argon2";
import { generateSecret, generateURI, verify } from "otplib";
import type { AdminRole } from "@binshahid/shared/enums";
import { AdminModel, type AdminDoc } from "../admins/admin.model.ts";
import { decryptSecret, encryptSecret } from "../../lib/crypto.ts";
import { badRequest, conflict, unauthorized } from "../../lib/errors.ts";

const INVALID = "Email or password is incorrect";
const TOTP_ISSUER = "BinShahid Nexus";

/** Hash used when the email doesn't exist, so response time doesn't reveal valid emails. */
let dummyHash: string | undefined;
export async function equaliseTiming(password: string) {
  dummyHash ??= await argon2.hash("not-a-real-password-placeholder");
  await argon2.verify(dummyHash, password).catch(() => false);
}

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export interface LoginResult {
  status: "ok" | "totp_required";
  admin?: AdminDoc;
}

export interface AuthServiceDeps {
  totpKey: string;
}

export function createAuthService({ totpKey }: AuthServiceDeps) {
  async function verifyTotp(admin: AdminDoc, encSecret: string, token: string): Promise<boolean> {
    const result = await verify({
      secret: decryptSecret(encSecret, totpKey),
      token,
      epochTolerance: 30,
      ...(typeof admin.totpLastStep === "number" ? { afterTimeStep: admin.totpLastStep } : {}),
    });
    // The functional API returns an HOTP-or-TOTP result; TOTP results carry the time step.
    if (!result.valid || !("timeStep" in result)) return false;
    admin.totpLastStep = result.timeStep;
    return true;
  }

  return {
    /** Password check, then TOTP when 2FA is enabled (SEC-01). */
    async login(email: string, password: string, totp?: string): Promise<LoginResult> {
      const admin = await AdminModel.findOne({ email }).select("+passwordHash +totpSecretEnc +totpLastStep");
      if (!admin) {
        await equaliseTiming(password);
        throw unauthorized(INVALID);
      }
      const passwordOk = await argon2.verify(admin.passwordHash, password).catch(() => false);
      if (!passwordOk || admin.status !== "active") throw unauthorized(INVALID);
      if (admin.totpEnabled) {
        if (!totp) return { status: "totp_required" };
        if (!admin.totpSecretEnc || !(await verifyTotp(admin, admin.totpSecretEnc, totp))) {
          throw unauthorized("The authentication code is incorrect");
        }
      }
      admin.lastLoginAt = new Date();
      await admin.save();
      return { status: "ok", admin };
    },

    async findActive(id: string): Promise<AdminDoc | null> {
      const admin = await AdminModel.findById(id);
      return admin && admin.status === "active" ? admin : null;
    },

    async createAdmin(input: { name: string; email: string; password: string; roles: AdminRole[] }): Promise<AdminDoc> {
      if (await AdminModel.exists({ email: input.email })) throw conflict("An admin with this email already exists");
      return AdminModel.create({ name: input.name, email: input.email, roles: input.roles, passwordHash: await hashPassword(input.password) });
    },

    /** Starts 2FA setup: stores a pending secret and returns the otpauth URI for the QR code. */
    async startTotpSetup(adminId: string): Promise<{ secret: string; otpauthUri: string }> {
      const admin = await AdminModel.findById(adminId);
      if (!admin) throw unauthorized();
      const secret = generateSecret();
      admin.totpPendingEnc = encryptSecret(secret, totpKey);
      await admin.save();
      return { secret, otpauthUri: generateURI({ issuer: TOTP_ISSUER, label: admin.email, secret }) };
    },

    async enableTotp(adminId: string, code: string): Promise<void> {
      const admin = await AdminModel.findById(adminId).select("+totpPendingEnc +totpLastStep");
      if (!admin?.totpPendingEnc) throw badRequest("Start 2FA setup first");
      if (!(await verifyTotp(admin, admin.totpPendingEnc, code))) throw badRequest("The authentication code is incorrect");
      admin.totpSecretEnc = admin.totpPendingEnc;
      admin.totpPendingEnc = undefined;
      admin.totpEnabled = true;
      await admin.save();
    },

    async disableTotp(adminId: string, code: string): Promise<void> {
      const admin = await AdminModel.findById(adminId).select("+totpSecretEnc +totpLastStep");
      if (!admin?.totpEnabled || !admin.totpSecretEnc) throw badRequest("2FA is not enabled");
      if (!(await verifyTotp(admin, admin.totpSecretEnc, code))) throw badRequest("The authentication code is incorrect");
      admin.totpEnabled = false;
      admin.totpSecretEnc = undefined;
      admin.totpLastStep = undefined;
      await admin.save();
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
