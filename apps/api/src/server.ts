import { createApp } from "./app.ts";

const port = Number.parseInt(process.env.API_PORT ?? "4000", 10);

const server = createApp().listen(port, () => {
  // Structured logging (pino) arrives in T0.12.
  console.log(`[api] listening on http://localhost:${port}/v1`);
});

function shutdown(signal: string) {
  console.log(`[api] ${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
