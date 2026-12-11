import { createHash } from "node:crypto";
import type { Queue } from "bullmq";
import type { EmailMessage } from "../adapters/email/types.ts";

/** Notification events routed to the team (ADM-03) — recipients come from notification-settings. */
export type NotifyEvent = "rfq.new" | "enquiry.new" | "lead.new" | "payment.updated";

export interface Notifier {
  /** Queues an email; it is sent by the worker with retries (ADR-008), never inline. */
  email(message: EmailMessage, meta: { event: NotifyEvent | "customer.confirmation" | "customer.account"; reference?: string }): Promise<void>;
}

export function createQueueNotifier(emailQueue: Queue): Notifier {
  return {
    async email(message, meta) {
      // Same event + reference + recipients → same job id, so a retried request doesn't email twice.
      const jobId = meta.reference
        ? `${meta.event}-${meta.reference}-${createHash("sha256").update(String(message.to)).digest("hex").slice(0, 16)}`.replace(/[^\w.-]/g, "_")
        : undefined;
      await emailQueue.add(meta.event, { message, meta }, jobId ? { jobId } : {});
    },
  };
}

/** Test/no-op notifier that records what would have been sent. */
export function createMemoryNotifier(): Notifier & { sent: { message: EmailMessage; meta: { event: string; reference?: string } }[] } {
  const sent: { message: EmailMessage; meta: { event: string; reference?: string } }[] = [];
  return {
    sent,
    async email(message, meta) {
      sent.push({ message, meta });
    },
  };
}
