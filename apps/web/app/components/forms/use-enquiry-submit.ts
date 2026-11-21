import { useState } from "react";
import { useNavigate } from "react-router";
import type { Country } from "@binshahid/shared/enums";
import { PATHS } from "~/lib/site";
import { submitForm, type SubmissionKind } from "~/lib/submit";

/** Submits a validated form and moves to the confirmation page with the reference. */
export function useEnquirySubmit(kind: SubmissionKind = "enquiry") {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  async function submit(country: Country, payload: unknown, files: File[], service: string) {
    setPending(true);
    try {
      const result = await submitForm(kind, country, { payload, fileCount: files.length });
      const params = new URLSearchParams({ ref: result.reference, service });
      if (result.preview) params.set("preview", "1");
      await navigate(`${PATHS.enquiryReceived}?${params.toString()}`);
    } finally {
      setPending(false);
    }
  }

  return { submit, pending };
}
