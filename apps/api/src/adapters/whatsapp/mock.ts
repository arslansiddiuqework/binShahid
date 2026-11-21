import { randomUUID } from "node:crypto";
import type { WhatsAppMessage, WhatsAppProvider } from "./types.ts";

export function createMockWhatsAppProvider(): WhatsAppProvider & { sent: WhatsAppMessage[] } {
  const sent: WhatsAppMessage[] = [];
  return {
    id: "mock",
    sent,
    async sendTemplate(message) {
      sent.push(message);
      return { messageId: randomUUID() };
    },
  };
}
