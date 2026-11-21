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
    async delete(key) {
      objects.delete(key);
    },
  };
}
