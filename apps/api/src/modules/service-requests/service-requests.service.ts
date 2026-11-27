import type { EnquirySubmission } from "@binshahid/shared/schemas";
import type { RfqStatus } from "@binshahid/shared/enums";
import type { StorageProvider } from "../../adapters/storage/types.ts";
import { storeAttachments } from "../../lib/attachments.ts";
import { nextReference } from "../../lib/counters.ts";
import { customerConfirmation, teamEnquiryNotification } from "../../lib/email-templates.ts";
import { badRequest, notFound } from "../../lib/errors.ts";
import type { Notifier } from "../../lib/notify.ts";
import { pageOf, toSkip } from "../../lib/pagination.ts";
import type { CatalogueService } from "../catalogue/catalogue.service.ts";
import { listFilter, listSort } from "../common/listing.ts";
import { teamRecipients } from "../common/recipients.ts";
import type { SettingsService } from "../settings/settings.service.ts";
import { ServiceRequestModel } from "./service-request.model.ts";
import { recordAudit } from "../audit/audit.service.ts";

export interface ServiceRequestDeps {
  storage: StorageProvider;
  notifier: Notifier;
  settings: SettingsService;
  catalogue: CatalogueService;
  fallbackRecipients: string[];
}

/** Service enquiries from every public form (T1.07, FORM-01) and the admin workflow (ADM-02). */
export function createServiceRequestsService({ storage, notifier, settings, catalogue, fallbackRecipients }: ServiceRequestDeps) {
  return {
    async create(input: EnquirySubmission, files: Express.Multer.File[] | undefined) {
      // FBA/FBN: every product must be eligible and available in the destination market (MKT-01).
      if (input.type === "fba_fbn") {
        const eligible = new Set((await catalogue.eligible(input.marketplace, input.destinationCountry)).map((p) => p.id));
        if (input.lines.some((l) => !eligible.has(l.productId))) throw badRequest("Some products aren't eligible for this marketplace in the selected country.");
      }
      // C-06: customs/insurance/door-to-door are offered only when their flag is on — enforced here too, not just in the UI.
      if (input.type === "china") {
        const flags = await settings.get("feature-flags");
        if (input.destinationType === "address" && !flags.offersDoorToDoor) throw badRequest("Delivery to an address isn't offered. Choose a warehouse or port.");
        if (!flags.offersInsurance) delete (input as { insuranceRequested?: unknown }).insuranceRequested;
      }
      const { type, contact, consent: _consent, ...details } = input;
      const country = contact.country;
      const attachments = await storeAttachments(storage, "enquiries", files);
      const reference = await nextReference("SR", country);
      const doc = await ServiceRequestModel.create({
        reference,
        type,
        country,
        details,
        contact,
        attachments,
        status: "new",
        statusHistory: [{ status: "new", at: new Date() }],
        consentAt: new Date(),
      });

      const to = await teamRecipients(settings, "enquiry.new", fallbackRecipients);
      if (to.length) await notifier.email(teamEnquiryNotification(to, { reference, type, country, company: contact.company, name: contact.name, email: contact.email, phone: contact.phone }), { event: "enquiry.new", reference });
      await notifier.email(customerConfirmation("enquiry", contact.email, contact.name, reference), { event: "customer.confirmation", reference });
      return { reference: doc.reference, status: doc.status };
    },

    async list(q: { page: number; limit: number; sort?: string | undefined; status?: string | undefined; type?: string | undefined; country?: string | undefined; q?: string | undefined }) {
      const filter = listFilter(q, ["reference", "contact.company", "contact.email", "contact.name"]);
      const [items, total] = await Promise.all([
        ServiceRequestModel.find(filter).sort(listSort(q.sort)).skip(toSkip(q).skip).limit(q.limit),
        ServiceRequestModel.countDocuments(filter),
      ]);
      return pageOf(items.map((d) => d.toJSON()), total, q);
    },

    async get(id: string) {
      const doc = await ServiceRequestModel.findById(id);
      if (!doc) throw notFound("Enquiry not found");
      return doc.toJSON();
    },

    async setStatus(id: string, status: RfqStatus, adminId: string) {
      const doc = await ServiceRequestModel.findById(id);
      if (!doc) throw notFound("Enquiry not found");
      if (doc.status !== status) {
        await recordAudit({ actor: adminId, entity: "service-request", entityId: doc.reference, action: "status_change", diff: { status: { from: doc.status, to: status } } });
        doc.status = status;
        doc.statusHistory.push({ status, at: new Date(), by: adminId });
        await doc.save();
      }
      return doc.toJSON();
    },

    async attachmentUrl(id: string, index: number) {
      const doc = await ServiceRequestModel.findById(id);
      const att = doc?.attachments[index];
      if (!att) throw notFound("Attachment not found");
      return storage.getSignedUrl(att.storageKey, 300);
    },
  };
}

export type ServiceRequestsService = ReturnType<typeof createServiceRequestsService>;
