import type { NotifyEvent } from "../../lib/notify.ts";
import type { SettingsService } from "../settings/settings.service.ts";

/** Team recipients for an event: notification-settings first, then NOTIFY_EMAILS (Q-05). */
export async function teamRecipients(settings: SettingsService, event: Exclude<NotifyEvent, "payment.updated"> | "payment.updated", fallback: string[]): Promise<string[]> {
  const configured = (await settings.get("notification-settings")).recipients[event].emails;
  return configured.length ? configured : fallback;
}
