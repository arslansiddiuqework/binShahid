import { COUNTRY_CURRENCY, type RfqStatus } from "@binshahid/shared/enums";
import { tierForQty } from "@binshahid/shared/money";
import type { PortalRfq, RfqSubmitInput } from "@binshahid/shared/schemas";
import type { StorageProvider } from "../../adapters/storage/types.ts";
import { storeAttachments } from "../../lib/attachments.ts";
import { nextReference } from "../../lib/counters.ts";
import { customerConfirmation, teamRfqNotification } from "../../lib/email-templates.ts";
import { badRequest, notFound } from "../../lib/errors.ts";
import type { Notifier } from "../../lib/notify.ts";
import { pageOf, toSkip } from "../../lib/pagination.ts";
import type { CatalogueService } from "../catalogue/catalogue.service.ts";
import { listFilter, listSort } from "../common/listing.ts";
import { teamRecipients } from "../common/recipients.ts";
import type { SettingsService } from "../settings/settings.service.ts";
import { RfqModel } from "./rfq.model.ts";
import { recordAudit } from "../audit/audit.service.ts";

export interface RfqDeps {
  storage: StorageProvider;
  notifier: Notifier;
  settings: SettingsService;
  catalogue: CatalogueService;
  fallbackRecipients: string[];
}

export const MAX_RFQ_LINES = 50;

/** RFQ submission (CAT-03..07) and admin workflow (ADM-02, T2.07). Every check runs server-side. */
export function createRfqsService({ storage, notifier, settings, catalogue, fallbackRecipients }: RfqDeps) {
  return {
    async create(input: RfqSubmitInput, files: Express.Multer.File[] | undefined, customerId?: string) {
      if (input.lines.length > MAX_RFQ_LINES) throw badRequest(`An RFQ can have up to ${MAX_RFQ_LINES} products.`);
      const ids = input.lines.map((l) => l.productId);
      if (new Set(ids).size !== ids.length) throw badRequest("Each product can appear only once.");
      const validIds = ids.filter((id) => /^[a-f\d]{24}$/i.test(id));
      const products = await catalogue.findForRfq(validIds);

      const problems: { productId: string; code: string; message: string }[] = [];
      const lines = input.lines.map((l) => {
        const p = products.get(l.productId);
        const offer = p?.countryOffers.find((o) => o.country === input.country);
        if (!p || !offer?.available) {
          problems.push({ productId: l.productId, code: "unavailable", message: "This product isn't available in the selected market." });
          return null;
        }
        // CAT-04: MOQ is enforced on the server, whatever the browser sent.
        if (l.qty < offer.moq) problems.push({ productId: l.productId, code: "below_moq", message: `Minimum order quantity is ${offer.moq}.` });
        // MKT-01: Amazon FBA / Noon FBN requests only take eligible products.
        const eligible = input.supplyModel === "wholesale" || (input.supplyModel === "amazon_fba" ? p.fbaEligible : p.fbnEligible);
        if (!eligible) problems.push({ productId: l.productId, code: "not_eligible", message: `This product isn't eligible for ${input.supplyModel === "amazon_fba" ? "Amazon FBA" : "Noon FBN"}.` });
        // Indicative price snapshot for the sales team only; never sent back to the visitor (CAT-02).
        const tier = offer.showPrice ? tierForQty(offer.priceTiers, l.qty) : null;
        return { product: p._id, sku: p.sku, name: p.name, qty: l.qty, moqAtRequest: offer.moq, indicativeUnitPriceMinor: tier?.unitPriceMinor ?? null };
      });
      if (problems.length) throw badRequest("Some products need attention.", problems);

      const prepRequirements = input.supplyModel === "wholesale" ? [] : input.prepRequirements;
      const attachments = await storeAttachments(storage, "rfqs", files);
      const reference = await nextReference("RFQ", input.country);
      const currency = COUNTRY_CURRENCY[input.country];
      const validLines = lines.filter((l): l is NonNullable<typeof l> => l !== null);
      const doc = await RfqModel.create({
        reference,
        country: input.country,
        currency,
        supplyModel: input.supplyModel,
        lines: validLines,
        prepRequirements,
        contact: input.contact,
        ...(customerId ? { customer: customerId } : {}),
        notes: input.notes || undefined,
        attachments,
        status: "new",
        statusHistory: [{ status: "new", at: new Date() }],
        consentAt: new Date(),
      });

      const to = await teamRecipients(settings, "rfq.new", fallbackRecipients);
      if (to.length) {
        await notifier.email(
          teamRfqNotification(to, { reference, country: input.country, supplyModel: input.supplyModel, company: input.contact.company, email: input.contact.email, lines: validLines, prepRequirements, currency }),
          { event: "rfq.new", reference },
        );
      }
      await notifier.email(customerConfirmation("rfq", input.contact.email, input.contact.name, reference), { event: "customer.confirmation", reference });
      return { reference: doc.reference, status: doc.status };
    },

    /** The signed-in customer's own RFQs: only the fields they need, never admin notes or prices. */
    async listForCustomer(customerId: string): Promise<PortalRfq[]> {
      const docs = await RfqModel.find({ customer: customerId }).sort({ createdAt: -1 }).limit(100);
      return docs.map((d) => ({ id: String(d._id), reference: d.reference, status: d.status, supplyModel: d.supplyModel, country: d.country, currency: d.currency, lineCount: d.lines.length, createdAt: d.get("createdAt").toISOString() }));
    },

    async list(q: { page: number; limit: number; sort?: string | undefined; status?: string | undefined; supplyModel?: string | undefined; country?: string | undefined; q?: string | undefined }) {
      const filter = listFilter(q, ["reference", "contact.company", "contact.email", "contact.name"]);
      const [items, total] = await Promise.all([
        RfqModel.find(filter).sort(listSort(q.sort)).skip(toSkip(q).skip).limit(q.limit),
        RfqModel.countDocuments(filter),
      ]);
      return pageOf(items.map((d) => d.toJSON()), total, q);
    },

    async get(id: string) {
      const doc = await RfqModel.findById(id);
      if (!doc) throw notFound("RFQ not found");
      return doc.toJSON();
    },

    async setStatus(id: string, status: RfqStatus, adminId: string) {
      const doc = await RfqModel.findById(id);
      if (!doc) throw notFound("RFQ not found");
      if (doc.status !== status) {
        await recordAudit({ actor: adminId, entity: "rfq", entityId: doc.reference, action: "status_change", diff: { status: { from: doc.status, to: status } } });
        doc.status = status;
        doc.statusHistory.push({ status, at: new Date(), by: adminId });
        await doc.save();
      }
      return doc.toJSON();
    },

    async attachmentUrl(id: string, index: number) {
      const doc = await RfqModel.findById(id);
      const att = doc?.attachments[index];
      if (!att) throw notFound("Attachment not found");
      return storage.getSignedUrl(att.storageKey, 300);
    },
  };
}

export type RfqsService = ReturnType<typeof createRfqsService>;
