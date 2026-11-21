import mongoose from "mongoose";
import { inject } from "vitest";

/** Connects mongoose to a fresh database on the shared test container. */
export async function connectTestDb(name: string): Promise<typeof mongoose> {
  const uri = inject("mongoUri");
  const url = new URL(uri);
  url.pathname = `/${name}`;
  mongoose.set("strictQuery", true);
  mongoose.set("sanitizeFilter", true);
  return mongoose.connect(url.toString());
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
