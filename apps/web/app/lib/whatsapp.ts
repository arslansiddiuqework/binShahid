import { PATHS } from "./site";

/**
 * wa.me click-to-chat link (AI-09). Falls back to the contact page while the
 * WhatsApp number is not configured (Q-05).
 */
export function whatsappHref(number: string, message?: string): string {
  if (!number) return PATHS.contact;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${text}`;
}

export function isExternalWhatsapp(number: string): boolean {
  return number.length > 0;
}
