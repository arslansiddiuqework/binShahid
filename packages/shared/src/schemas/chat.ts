import { z } from "zod";
import { COUNTRIES } from "../enums.ts";

/** AI chat (T1.12, AI-01). One user message per request; the API keeps the transcript. */
export const chatRequestSchema = z.object({
  /** Random token returned by the first reply; not the database id. */
  sessionToken: z.string().regex(/^[A-Za-z0-9_-]{32,64}$/).optional(),
  message: z.string().trim().min(1, { error: "validation.required" }).max(1000, { error: "validation.tooLong" }),
  country: z.enum(COUNTRIES).optional(),
  turnstileToken: z.string().max(2048).optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

/**
 * - `reply`: the assistant's answer (already guardrail-checked).
 * - `handoff`: the assistant suggested talking to the team (show WhatsApp + lead form).
 * - `unavailable`: assistant off, over budget or session limit reached; the widget shows the lead form.
 */
export interface ChatResponse {
  sessionToken: string | null;
  reply: string;
  handoff: boolean;
  leadCreated: boolean;
  unavailable: false | "disabled" | "budget" | "session_limit" | "error";
}

/** Admin transcript list (sales). */
export const chatSessionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  flagged: z.enum(["true", "false"]).optional(),
});
