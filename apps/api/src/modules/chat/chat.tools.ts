import { z } from "zod";
import { COUNTRIES, SERVICE_FORM_TYPES, type Country } from "@binshahid/shared/enums";
import { chatLeadSchema } from "@binshahid/shared/schemas";
import type { AiTool } from "../../adapters/ai/types.ts";

/**
 * Tools the assistant may call (docs/05). Every tool reads published data only or creates a lead;
 * inputs are re-validated with zod because model output is untrusted.
 */
export const CHAT_TOOLS: AiTool[] = [
  {
    name: "search_faqs",
    description:
      "Search BinShahid Trading's published, approved FAQs. Use it before answering any question about services, MOQs, pricing, processes, shipping or policies. Returns matching question/answer pairs, or an empty list when nothing approved matches.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "The customer's question in a few keywords, e.g. 'pallet storage price KSA'." },
        country: { type: "string", enum: [...COUNTRIES], description: "AE for the UAE or SA for KSA, if known." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "create_lead",
    description:
      "Send the customer's request to the BinShahid team so they follow up with a quotation or answer. Only call it after the customer has given their details and agreed to be contacted.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        company: { type: "string" },
        country: { type: "string", enum: [...COUNTRIES], description: "AE (UAE) or SA (KSA)." },
        email: { type: "string" },
        whatsapp: { type: "string", description: "Digits with country code, optional." },
        service: { type: "string", enum: [...SERVICE_FORM_TYPES], description: "Closest service; use 'general' for wholesale products or anything else." },
        quantity: { type: "string" },
        details: { type: "string", description: "What the customer needs: products, quantities, shipment or service details." },
        consent_confirmed: { type: "boolean", description: "True only if the customer agreed to be contacted by the team." },
      },
      required: ["name", "country", "email", "service", "details", "consent_confirmed"],
      additionalProperties: false,
    },
  },
  {
    name: "handoff_to_human",
    description: "Offer the customer a conversation with the BinShahid team on WhatsApp. Use when they ask for a person, are unhappy, or need something the tools can't answer.",
    inputSchema: {
      type: "object",
      properties: { reason: { type: "string", description: "Short reason for the handoff." } },
      required: ["reason"],
      additionalProperties: false,
    },
  },
];

export const searchFaqsInput = z.object({ query: z.string().trim().min(1).max(300), country: z.enum(COUNTRIES).optional() });
export const handoffInput = z.object({ reason: z.string().trim().max(300).default("") });

/** Maps the tool input onto the website's lead schema (same validation as the lead form). */
export function parseLeadInput(input: Record<string, unknown>, fallbackCountry?: Country) {
  return chatLeadSchema.safeParse({
    name: input.name,
    company: input.company ?? "",
    country: input.country ?? fallbackCountry,
    email: input.email,
    whatsapp: typeof input.whatsapp === "string" ? input.whatsapp.replace(/\D/g, "") : "",
    service: input.service,
    quantity: input.quantity ?? "",
    details: input.details,
    consent: input.consent_confirmed === true,
  });
}
