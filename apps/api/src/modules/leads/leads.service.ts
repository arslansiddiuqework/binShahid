import type { ChatLeadInput } from "@binshahid/shared/schemas";
import type { LeadStatus } from "@binshahid/shared/enums";
import type { CrmProvider } from "../../adapters/crm/types.ts";
import { teamLeadNotification } from "../../lib/email-templates.ts";
import { notFound } from "../../lib/errors.ts";
import type { Notifier } from "../../lib/notify.ts";
import { pageOf, toSkip } from "../../lib/pagination.ts";
import { listFilter, listSort } from "../common/listing.ts";
import { teamRecipients } from "../common/recipients.ts";
import type { SettingsService } from "../settings/settings.service.ts";
import { LeadModel } from "./lead.model.ts";
import { recordAudit } from "../audit/audit.service.ts";

/** Leads from the chat widget (AI-07, AI-08); routed to the team by email and CRM (if chosen, Q-06). */
export function createLeadsService({ notifier, settings, crm, fallbackRecipients }: { notifier: Notifier; settings: SettingsService; crm: CrmProvider; fallbackRecipients: string[] }) {
  return {
    async create(input: ChatLeadInput, link: { chatSession?: string } = {}) {
      const { consent: _consent, ...data } = input;
      const doc = await LeadModel.create({ ...data, company: data.company || undefined, whatsapp: data.whatsapp || undefined, quantity: data.quantity || undefined, source: "chatbot", status: "new", consentAt: new Date(), ...(link.chatSession ? { chatSession: link.chatSession } : {}) });
      const to = await teamRecipients(settings, "lead.new", fallbackRecipients);
      if (to.length) await notifier.email(teamLeadNotification(to, { name: data.name, company: data.company || undefined, country: data.country, email: data.email, service: data.service, details: data.details }), { event: "lead.new", reference: String(doc._id) });
      await crm.upsertLead({ source: "chatbot", name: data.name, email: data.email, country: data.country, service: data.service, ...(data.company ? { company: data.company } : {}) });
      return { id: String(doc._id) };
    },

    async list(q: { page: number; limit: number; sort?: string | undefined; status?: string | undefined; q?: string | undefined }) {
      const filter = listFilter(q, ["name", "company", "email"]);
      const [items, total] = await Promise.all([LeadModel.find(filter).sort(listSort(q.sort)).skip(toSkip(q).skip).limit(q.limit), LeadModel.countDocuments(filter)]);
      return pageOf(items.map((d) => d.toJSON()), total, q);
    },

    async setStatus(id: string, status: LeadStatus, adminId?: string) {
      const before = await LeadModel.findById(id);
      if (!before) throw notFound("Lead not found");
      const doc = await LeadModel.findByIdAndUpdate(id, { status }, { returnDocument: "after" });
      if (!doc) throw notFound("Lead not found");
      if (before.status !== status) await recordAudit({ actor: adminId, entity: "lead", entityId: id, action: "status_change", diff: { status: { from: before.status, to: status } } });
      return doc.toJSON();
    },
  };
}

export type LeadsService = ReturnType<typeof createLeadsService>;
