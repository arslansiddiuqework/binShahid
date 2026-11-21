import mongoose from "mongoose";
import type { Logger } from "pino";

/**
 * MongoDB connection. `sanitizeFilter` + `strictQuery` are set globally so query filters built
 * from user input can't smuggle operators like `$ne` / `$where` (ADR-010, NoSQL injection rule).
 */
export async function connectMongo(uri: string, logger: Logger): Promise<typeof mongoose> {
  mongoose.set("strictQuery", true);
  mongoose.set("sanitizeFilter", true);
  mongoose.connection.on("disconnected", () => logger.warn("mongo disconnected"));
  mongoose.connection.on("reconnected", () => logger.info("mongo reconnected"));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  logger.info("mongo connected");
  return mongoose;
}

export function mongoReady(): boolean {
  return mongoose.connection.readyState === 1;
}
