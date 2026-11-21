import { parseArgs } from "node:util";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { ADMIN_ROLES, type AdminRole } from "@binshahid/shared/enums";
import { createAdminSchema } from "@binshahid/shared/schemas";
import { connectMongo } from "../config/db.ts";
import { parseEnv } from "../config/env.ts";
import { createLogger } from "../config/logger.ts";
import { AdminModel } from "../modules/admins/admin.model.ts";
import { createAuthService } from "../modules/auth/auth.service.ts";
import { ask } from "./prompt.ts";

/**
 * Creates an admin (T0.09). Usage:
 *   pnpm create-admin                          # interactive, first super admin
 *   pnpm create-admin --email a@b.com --name "A" --roles sales,accounts
 * The password is typed (hidden) or read from CREATE_ADMIN_PASSWORD for automation. It is never printed.
 */
async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" }, roles: { type: "string" } },
  });
  const env = parseEnv();
  const logger = createLogger("error");
  await connectMongo(env.MONGO_URI, logger);
  await AdminModel.init();

  const email = values.email ?? (await ask("Email: "));
  const name = values.name ?? (await ask("Full name: "));
  const roles = (values.roles ?? "super_admin").split(",").map((r) => r.trim()) as AdminRole[];
  if (!roles.every((r) => ADMIN_ROLES.includes(r))) throw new Error(`Roles must be from: ${ADMIN_ROLES.join(", ")}`);

  let password = process.env.CREATE_ADMIN_PASSWORD ?? "";
  if (!password) {
    password = await ask("Password (min 12 characters): ", true);
    const confirm = await ask("Confirm password: ", true);
    if (password !== confirm) throw new Error("Passwords don't match");
  }

  const input = createAdminSchema.parse({ email, name, password, roles });
  const service = createAuthService({ totpKey: env.TOTP_ENCRYPTION_KEY ?? Buffer.alloc(32).toString("base64") });
  const admin = await service.createAdmin(input);
  console.log(`Created admin ${admin.email} with roles: ${admin.roles.join(", ")}`);
  console.log("Next: sign in to the admin panel and turn on two-factor authentication.");
}

main()
  .catch((err: unknown) => {
    const FRIENDLY: Record<string, string> = {
      "validation.passwordLength": "Password must be at least 12 characters.",
      "validation.email": "Enter a valid email address.",
      "validation.required": "Name is required.",
    };
    const message =
      err instanceof ZodError
        ? err.issues.map((i) => FRIENDLY[i.message] ?? `${i.path.join(".")}: ${i.message}`).join(" ")
        : err instanceof Error
          ? err.message
          : String(err);
    console.error(`create-admin failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
