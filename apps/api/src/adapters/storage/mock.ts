import type { StorageProvider } from "./types.ts";

export function createMockStorageProvider(): StorageProvider & { objects: Map<string, { body: Buffer; contentType: string }> } {
  const objects = new Map<string, { body: Buffer; contentType: string }>();
  return {
    id: "mock",
    objects,
    async put(key, body, contentType) {
      objects.set(key, { body, contentType });
      return { key, size: body.length, contentType };
    },
    async getSignedUrl(key) {
      return `mock://storage/${encodeURIComponent(key)}`;
    },
    async get(key) {
      const o = objects.get(key);
      return o ? { body: o.body, contentType: o.contentType } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
}
