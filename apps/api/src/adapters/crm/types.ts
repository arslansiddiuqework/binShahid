/** Optional CRM sync (Q-06). Default provider is "none". */
export interface CrmLead {
  source: "chatbot" | "form" | "whatsapp" | "rfq";
  name: string;
  company?: string;
  email: string;
  phone?: string;
  country: "AE" | "SA";
  service?: string;
  reference?: string;
}

export interface CrmProvider {
  id: string;
  upsertLead(lead: CrmLead): Promise<{ externalId: string | null }>;
}
