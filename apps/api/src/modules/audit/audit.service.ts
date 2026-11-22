import { AuditModel, type AuditAction } from "./audit.model.ts";

const SECRET_KEYS = /password|secret|token|totp|apikey|api_key/i;

/** Removes secret-looking fields before anything reaches the audit log (SEC-05). */
function scrub(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? "[REDACTED]" : scrub(v, depth + 1)]));
}

/** Only the fields that changed, as { field: { from, to } } (top level). */
export function changedFields(before: Record<string, unknown> | null | undefined, after: Record<string, unknown>) {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of new Set([...Object.keys(before ?? {}), ...Object.keys(after)])) {
    const a = before?.[key];
    const b = after[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) out[key] = { from: a, to: b };
  }
  return out;
}

export interface AuditEntry {
  actor?: string | undefined;
  actorEmail?: string | undefined;
  entity: string;
  entityId?: string | undefined;
  action: AuditAction;
  diff?: unknown;
}

/** Records an audit entry (ADM-05). Never throws into the request: auditing failures are logged by the caller. */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  await AuditModel.create({ ...entry, diff: entry.diff === undefined ? undefined : scrub(entry.diff) });
}

export async function listAudit(q: { page: number; limit: number; entity?: string | undefined; entityId?: string | undefined }) {
  const filter: Record<string, unknown> = {};
  if (q.entity) filter.entity = q.entity;
  if (q.entityId) filter.entityId = q.entityId;
  const [items, total] = await Promise.all([
    AuditModel.find(filter).sort({ at: -1 }).skip((q.page - 1) * q.limit).limit(q.limit),
    AuditModel.countDocuments(filter),
  ]);
  return { items: items.map((d) => d.toJSON()), page: q.page, limit: q.limit, total, pages: Math.max(1, Math.ceil(total / q.limit)) };
}
