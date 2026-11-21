import request from "supertest";
import type { Express } from "express";

/** Logs in through the real endpoints and returns an agent plus its CSRF token. */
export async function loginAs(app: Express, email: string, password: string) {
  const agent = request.agent(app);
  const csrfRes = await agent.get("/v1/admin/auth/csrf");
  const res = await agent.post("/v1/admin/auth/login").set("x-csrf-token", csrfRes.body.csrfToken).send({ email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, csrf: res.body.csrfToken as string };
}
