import type { Country } from "@binshahid/shared/enums";

export type SubmissionKind = "enquiry" | "rfq" | "lead";

export interface SubmissionResult {
  reference: string;
  preview: boolean;
}

/**
 * Sends a form to the API. The API doesn't exist yet (frontend-only phase), so this
 * returns a clearly-labelled PREVIEW reference and sends nothing. Replace with a real
 * POST to /v1/public/* in T1.07 / T2.06.
 */
export async function submitForm(
  kind: SubmissionKind,
  country: Country,
  _payload: unknown,
): Promise<SubmissionResult> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const prefix = kind === "rfq" ? "RFQ" : kind === "lead" ? "LEAD" : "ENQ";
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return { reference: `PREVIEW-${prefix}-${country}-${random}`, preview: true };
}
