import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { ADMIN_ROLES, type AdminRole } from "@binshahid/shared/enums";
import { requireRole } from "../../src/middleware/auth.ts";
import { errorHandler } from "../../src/middleware/error-handler.ts";

/** Builds an app whose fake session has the given roles, with one route per guard. */
function appWithRoles(roles: AdminRole[] | null) {
  const app = express();
  app.use((req, _res, next) => {
    (req as unknown as { session: unknown }).session = roles ? { adminId: "a1", roles } : {};
    next();
  });
  app.get("/content", requireRole("content_editor"), (_req, res) => res.json({ ok: true }));
  app.get("/finance", requireRole("accounts"), (_req, res) => res.json({ ok: true }));
  app.get("/rfqs", requireRole("sales", "operations"), (_req, res) => res.json({ ok: true }));
  app.get("/users", requireRole("super_admin"), (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

const EXPECTED: Record<AdminRole, Record<string, number>> = {
  super_admin: { "/content": 200, "/finance": 200, "/rfqs": 200, "/users": 200 },
  sales: { "/content": 403, "/finance": 403, "/rfqs": 200, "/users": 403 },
  accounts: { "/content": 403, "/finance": 200, "/rfqs": 403, "/users": 403 },
  operations: { "/content": 403, "/finance": 403, "/rfqs": 200, "/users": 403 },
  content_editor: { "/content": 200, "/finance": 403, "/rfqs": 403, "/users": 403 },
};

describe("requireRole — every role (T0.05, SEC-02)", () => {
  for (const role of ADMIN_ROLES) {
    it(`${role}`, async () => {
      const app = appWithRoles([role]);
      for (const [path, status] of Object.entries(EXPECTED[role])) {
        const res = await request(app).get(path);
        expect(res.status, `${role} ${path}`).toBe(status);
        if (status === 403) expect(res.body.error.code).toBe("forbidden");
      }
    });
  }

  it("rejects requests without a session (401)", async () => {
    const res = await request(appWithRoles(null)).get("/rfqs");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthorized");
  });
});
