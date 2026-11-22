import { z } from "zod";
import { COUNTRIES, SERVICE_FORM_TYPES } from "../enums.ts";
import { msg } from "./common.ts";

/** FAQ categories (docs/03-DATA-MODEL.md): service form types + general, wholesale, moq. */
export const FAQ_CATEGORIES = [...SERVICE_FORM_TYPES, "wholesale", "moq"] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];
export const FAQ_STATUSES = ["draft", "published"] as const;
export type FaqStatus = (typeof FAQ_STATUSES)[number];

/** Admin create/update (AI-02, T1.04). Only published FAQs reach the website and the AI. */
export const faqInputSchema = z.object({
  question: z.string().trim().min(5, { error: msg.required }).max(300, { error: msg.tooLong }),
  answer: z.string().trim().min(5, { error: msg.required }).max(3000, { error: msg.tooLong }),
  category: z.enum(FAQ_CATEGORIES, { error: msg.invalidChoice }),
  countries: z.array(z.enum(COUNTRIES)).min(1, { error: msg.minOne }),
  status: z.enum(FAQ_STATUSES),
  order: z.number().int().min(0).max(999).default(0),
});
export type FaqInput = z.infer<typeof faqInputSchema>;

export const faqPublicQuerySchema = z.object({
  category: z.enum(FAQ_CATEGORIES).optional(),
  country: z.enum(COUNTRIES).optional(),
});

export interface PublicFaq {
  id: string;
  question: string;
  answer: string;
  category: FaqCategory;
}
