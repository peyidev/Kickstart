import { Hono } from "hono";
import { db } from "../lib/db.js";

const publicRoutes = new Hono();

// ── GET /public/health ───────────────────────────────
// Useful for Docker health checks and uptime monitoring
publicRoutes.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── GET /public/stats ────────────────────────────────
// Public-safe stats for the landing page (no sensitive data)
publicRoutes.get("/stats", async (c) => {
  const [userCount, itemCount] = await Promise.all([
    db.user.count(),
    db.item.count(),
  ]);

  return c.json({
    success: true,
    data: { userCount, itemCount },
  });
});

export default publicRoutes;
