// Healthy when the worker refreshed its heartbeat in the last 60 seconds (see apps/api/src/worker.ts).
import { readFileSync } from "node:fs";

try {
  const last = Number(readFileSync(process.env.WORKER_HEARTBEAT_FILE ?? "/tmp/worker-heartbeat", "utf8"));
  process.exit(Date.now() - last < 60_000 ? 0 : 1);
} catch {
  process.exit(1);
}
