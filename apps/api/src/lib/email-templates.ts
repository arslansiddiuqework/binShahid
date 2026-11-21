import { formatMoney } from "@binshahid/shared/money";
import type { Currency } from "@binshahid/shared/enums";
import type { EmailMessage } from "../adapters/email/types.ts";

/**
 * Plain, compliant email templates (docs/07-CONTENT-RULES.md): no guarantees, indicative prices
 * flagged, UAE/KSA only. Every value is HTML-escaped.
 */
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const INDICATIVE = "Prices shown are indicative and subject to confirmation in your final quotation.";

function layout(title: string, rows: [string, string][], intro: string, footer?: string) {
  const text = [title, "", intro, "", ...rows.map(([k, v]) => `${k}: ${v}`), ...(footer ? ["", footer] : []), "", "BinShahid Trading — UAE and KSA"].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#0b1f3a;max-width:600px">
<h2 style="margin:0 0 12px">${esc(title)}</h2><p>${esc(intro)}</p>
<table style="border-collapse:collapse;width:100%">${rows.map(([k, v]) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #ede6da;color:#5b6576;width:40%">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #ede6da">${esc(v)}</td></tr>`).join("")}</table>
${footer ? `<p style="color:#5b6576;font-size:13px">${esc(footer)}</p>` : ""}<p style="color:#5b6576;font-size:12px">BinShahid Trading — UAE and KSA</p></div>`;
  return { text, html };
}

export function customerConfirmation(kind: "rfq" | "enquiry", to: string, name: string, reference: string): EmailMessage {
  const title = kind === "rfq" ? `We've received your RFQ ${reference}` : `We've received your enquiry ${reference}`;
  const { text, html } = layout(
    title,
    [["Reference", reference], ["Status", "New"]],
    `Hello ${name}, thank you for contacting BinShahid Trading. Our team will review your request and reply with next steps.`,
    kind === "rfq" ? INDICATIVE : undefined,
  );
  return { to, subject: title, text, html };
}

export function teamRfqNotification(to: string[], rfq: { reference: string; country: string; supplyModel: string; company: string; email: string; lines: { sku: string; name: string; qty: number; indicativeUnitPriceMinor?: number | null }[]; currency: Currency }): EmailMessage {
  const rows: [string, string][] = [
    ["Reference", rfq.reference],
    ["Market", rfq.country === "AE" ? "UAE" : "KSA"],
    ["Supply model", rfq.supplyModel],
    ["Company", rfq.company],
    ["Email", rfq.email],
    ...rfq.lines.map((l): [string, string] => [`${l.sku} × ${l.qty}`, `${l.name}${l.indicativeUnitPriceMinor != null ? ` · ${formatMoney(l.indicativeUnitPriceMinor, rfq.currency)}/unit (indicative)` : ""}`]),
  ];
  const { text, html } = layout(`New RFQ ${rfq.reference}`, rows, "A new RFQ was submitted on the website.", INDICATIVE);
  return { to, subject: `New RFQ ${rfq.reference} (${rfq.company})`, text, html };
}

export function teamEnquiryNotification(to: string[], e: { reference: string; type: string; country: string; company: string; name: string; email: string; phone: string }): EmailMessage {
  const { text, html } = layout(
    `New enquiry ${e.reference}`,
    [["Reference", e.reference], ["Service", e.type], ["Market", e.country === "AE" ? "UAE" : "KSA"], ["Name", e.name], ["Company", e.company], ["Email", e.email], ["Phone", e.phone]],
    "A new service enquiry was submitted on the website. Open the admin panel for full details and attachments.",
  );
  return { to, subject: `New enquiry ${e.reference} (${e.type})`, text, html };
}

export function teamLeadNotification(to: string[], l: { name: string; company?: string; country: string; email: string; service: string; details: string }): EmailMessage {
  const { text, html } = layout(
    "New chat lead",
    [["Name", l.name], ["Company", l.company ?? ""], ["Market", l.country === "AE" ? "UAE" : "KSA"], ["Email", l.email], ["Service", l.service], ["Details", l.details]],
    "A visitor left their details in the website chat.",
  );
  return { to, subject: `New chat lead (${l.service})`, text, html };
}
