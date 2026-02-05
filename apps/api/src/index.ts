import dotenv from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

// Load .env from monorepo root (two levels up from apps/api/src)
const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "../../../.env") });
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { corsMiddleware } from "./middleware/cors.js";
import { loggerMiddleware } from "./middleware/logger.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import publicRoutes from "./routes/public.js";
import workerRoutes from "./workers/trigger.js";
import settingsRoutes from "./routes/settings.js";
import aiRoutes from "./routes/ai.js";

// Start workers (they run in the same process for simplicity)
import "./workers/processor.js";

const app = new Hono();

// ── Global Middleware ────────────────────────────────
app.use("*", loggerMiddleware);
app.use("*", corsMiddleware);

// ── Routes (all under /api) ──────────────────────────
const api = new Hono();
api.route("/auth", authRoutes);         // /api/auth/login, /api/auth/register, /api/auth/me
api.route("/admin", adminRoutes);       // /api/admin/users, /api/admin/items, /api/admin/stats
api.route("/public", publicRoutes);     // /api/public/health, /api/public/stats
api.route("/workers", workerRoutes);    // /api/workers/trigger, /api/workers/status
api.route("/settings", settingsRoutes); // /api/settings (admin only)
api.route("/ai", aiRoutes);             // /api/ai/chat, /api/ai/stream, /api/ai/history
app.route("/api", api);

// ── Root ─────────────────────────────────────────────
app.get("/", (c) => {
  return c.json({
    name: "Kickstart API",
    version: "0.0.1",
    docs: {
      auth: "/api/auth/login | /api/auth/register | /api/auth/me",
      admin: "/api/admin/users | /api/admin/items | /api/admin/stats",
      public: "/api/public/health | /api/public/stats",
      workers: "/api/workers/trigger | /api/workers/status",
      settings: "/api/settings (admin only)",
      ai: "/api/ai/chat | /api/ai/stream | /api/ai/providers | /api/ai/history",
    },
  });
});

// ── Global Error Handler ─────────────────────────────
app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return c.json(
    { success: false, error: process.env.NODE_ENV === "development" ? err.message : "Internal server error" },
    500
  );
});

// ── Start Server ─────────────────────────────────────
const port = parseInt(process.env.API_PORT || "3000");

console.log(`\n🚀 Kickstart API running on http://localhost:${port}`);
console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
console.log(`   CORS origin: ${process.env.CORS_ORIGIN || "http://localhost:5173"}\n`);

serve({ fetch: app.fetch, port });
