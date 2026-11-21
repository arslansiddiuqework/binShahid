import { createTransport } from "nodemailer";
import type { EmailProvider } from "./types.ts";

/** SMTP via nodemailer — Mailpit in development (ADR-010). */
export function createSmtpEmailProvider({ host, port, from }: { host: string; port: number; from: string }): EmailProvider {
  const transport = createTransport({ host, port, secure: false });
  return {
    id: "smtp",
    async send(message) {
      const info = await transport.sendMail({ from, ...message });
      return { messageId: info.messageId };
    },
  };
}
