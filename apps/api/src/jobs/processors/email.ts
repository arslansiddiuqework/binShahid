import type { Job } from "bullmq";
import type { Logger } from "pino";
import type { EmailMessage, EmailProvider } from "../../adapters/email/types.ts";

/** Sends queued emails through the email adapter (T1.14). Failures retry with backoff. */
export function createEmailProcessor(email: EmailProvider) {
  return async (job: Job<{ message: EmailMessage; meta: { event: string; reference?: string } }>, logger: Logger) => {
    const { messageId } = await email.send(job.data.message);
    // Log the event and reference only — never recipients' details or message bodies (SEC-05).
    logger.info({ jobId: job.id, event: job.data.meta.event, reference: job.data.meta.reference, messageId }, "email sent");
    return { messageId };
  };
}
