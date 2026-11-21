import type { RedisClient } from "../config/redis.ts";

/** Short-lived JSON cache under `cache:*` (docs/02-ARCHITECTURE.md §5). Cleared on admin updates. */
export interface Cache {
  getOrSet<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>;
  invalidate(prefix: string): Promise<number>;
}

export const cacheKey = (...parts: string[]) => `cache:${parts.join(":")}`;

export function createCache(client: RedisClient): Cache {
  return {
    async getOrSet(key, ttlSeconds, load) {
      const hit = await client.get(key);
      if (hit !== null) return JSON.parse(hit) as never;
      const value = await load();
      await client.set(key, JSON.stringify(value), { expiration: { type: "EX", value: ttlSeconds } });
      return value;
    },
    async invalidate(prefix) {
      let deleted = 0;
      for await (const keys of client.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
        const batch = Array.isArray(keys) ? keys : [keys];
        if (batch.length) deleted += await client.del(batch);
      }
      return deleted;
    },
  };
}

/** No-op cache for tests and for running without Redis. */
export const noCache: Cache = {
  getOrSet: (_key, _ttl, load) => load(),
  invalidate: async () => 0,
};
