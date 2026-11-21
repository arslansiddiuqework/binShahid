import { randomUUID } from "node:crypto";
import type { EmailMessage, EmailProvider } from "./types.ts";

/** Keeps sent emails in memory (tests). In local dev use SMTP → Mailpit instead. */
export function createMockEmailProvider(): EmailProvider & { sent: EmailMessage[] } {
  const sent: EmailMessage[] = [];
  return {
    id: "mock",
    sent,
    async send(message) {
      sent.push(message);
      return { messageId: randomUUID() };
    },
  };
}
