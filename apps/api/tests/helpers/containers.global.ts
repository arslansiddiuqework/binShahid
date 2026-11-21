import { MongoDBContainer, type StartedMongoDBContainer } from "@testcontainers/mongodb";
import { RedisContainer, type StartedRedisContainer } from "@testcontainers/redis";
import type { TestProject } from "vitest/node";

/** Image tags match docker-compose (docs/02-ARCHITECTURE.md §1a). */
export const MONGO_IMAGE = "mongo:9.0";
export const REDIS_IMAGE = "redis:8-alpine";

let mongo: StartedMongoDBContainer | undefined;
let redis: StartedRedisContainer | undefined;

declare module "vitest" {
  export interface ProvidedContext {
    mongoUri: string;
    redisUrl: string;
  }
}

/** Starts one Mongo (single-node replica set) and one Redis for the whole integration run. */
export async function setup(project: TestProject) {
  [mongo, redis] = await Promise.all([new MongoDBContainer(MONGO_IMAGE).start(), new RedisContainer(REDIS_IMAGE).start()]);
  // directConnection is required to reach a single-node replica set from outside its container.
  project.provide("mongoUri", `${mongo.getConnectionString()}?directConnection=true`);
  project.provide("redisUrl", redis.getConnectionUrl());
}

export async function teardown() {
  await Promise.all([mongo?.stop(), redis?.stop()]);
}
