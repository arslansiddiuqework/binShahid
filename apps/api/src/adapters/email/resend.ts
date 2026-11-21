import type { EmailProvider } from "./types.ts";

/** Resend HTTP API — staging/production (ADR-010). Uses fetch, no SDK dependency. */
export function createResendEmailProvider({ apiKey, from }: { apiKey: string; from: string }): EmailProvider {
  return {
    id: "resend",
    async send(message) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
          ...(message.replyTo ? { reply_to: message.replyTo } : {}),
          ...(message.attachments
            ? { attachments: message.attachments.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })) }
            : {}),
        }),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}`);
      const data = (await res.json()) as { id: string };
      return { messageId: data.id };
    },
  };
}
