import type { CrmLead, CrmProvider } from "./types.ts";

/** `none`: CRM not chosen yet (Q-06) — leads stay in the admin dashboard and email. */
export const noneCrmProvider: CrmProvider = {
  id: "none",
  async upsertLead() {
    return { externalId: null };
  },
};

export function createMockCrmProvider(): CrmProvider & { leads: CrmLead[] } {
  const leads: CrmLead[] = [];
  return {
    id: "mock",
    leads,
    async upsertLead(lead) {
      leads.push(lead);
      return { externalId: `mock-${leads.length}` };
    },
  };
}
