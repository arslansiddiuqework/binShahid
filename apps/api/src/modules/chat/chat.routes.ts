import { Router, type RequestHandler } from "express";
import { chatRequestSchema, chatSessionListQuerySchema, idParamsSchema, type ChatRequest } from "@binshahid/shared/schemas";
import { requireRole } from "../../middleware/auth.ts";
import { validate } from "../../middleware/validate.ts";
import { verifyTurnstile } from "../../lib/turnstile.ts";
import type { ChatService } from "./chat.service.ts";

/** POST /v1/public/chat — rate-limited; Turnstile on the first message of a session (docs/05). */
export function chatPublicRoutes(service: ChatService, opts: { limiter: RequestHandler; turnstileSecret?: string | undefined }) {
  const router = Router();
  router.post("/chat", opts.limiter, validate({ body: chatRequestSchema }), async (req, res) => {
    const body = req.validated.body as ChatRequest;
    if (!body.sessionToken) await verifyTurnstile(opts.turnstileSecret, body.turnstileToken, req.ip);
    res.json(await service.reply(body));
  });
  return router;
}

/** Transcripts for the sales team (AI-09). */
export function chatAdminRoutes(service: ChatService) {
  const router = Router();
  router.get("/chat-sessions", requireRole("sales"), validate({ query: chatSessionListQuerySchema }), async (req, res) => {
    res.json(await service.adminList(req.validated.query as { page: number; limit: number; flagged?: "true" | "false" }));
  });
  router.get("/chat-sessions/:id", requireRole("sales"), validate({ params: idParamsSchema }), async (req, res) => {
    res.json(await service.adminGet((req.validated.params as { id: string }).id));
  });
  return router;
}
