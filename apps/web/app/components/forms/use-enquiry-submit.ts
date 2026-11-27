import { useState } from "react";
import { useNavigate } from "react-router";
import type { ServiceFormType } from "@binshahid/shared/enums";
import { useRootData } from "~/lib/root-data";
import { PATHS } from "~/lib/site";
import { submitEnquiry, SubmissionError } from "~/lib/submit";
import { track } from "~/lib/analytics";

/** Sends a validated enquiry to the API and moves to the confirmation page with its reference. */
export function useEnquirySubmit(type: ServiceFormType) {
  const navigate = useNavigate();
  const { config } = useRootData();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(payload: unknown, files: File[], turnstileToken?: string) {
    setPending(true);
    setError(null);
    try {
      const { reference } = await submitEnquiry(config.apiUrl, type, payload, files, turnstileToken);
      track({ name: "generate_lead", params: { form_type: type } });
      await navigate(`${PATHS.enquiryReceived}?${new URLSearchParams({ ref: reference, service: type })}`);
    } catch (err) {
      setError(err instanceof SubmissionError ? err.key : "errors.submit");
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error };
}
