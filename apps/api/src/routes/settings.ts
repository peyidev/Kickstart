import { Hono } from "hono";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { settingsService } from "../services/settings.js";

const settings = new Hono();

// All settings routes require admin
settings.use("/*", authMiddleware, requireRole("admin"));

// ── GET /settings ────────────────────────────────────
// Returns all settings (encrypted values are masked)
settings.get("/", async (c) => {
  const all = await settingsService.getAll();
  return c.json({ success: true, data: all });
});

// ── PUT /settings ────────────────────────────────────
// Upsert a setting: { key, value, encrypted?, group? }
settings.put("/", async (c) => {
  const { key, value, encrypted, group } = await c.req.json();

  if (!key || value === undefined) {
    return c.json({ success: false, error: "key and value are required" }, 400);
  }

  await settingsService.set(key, value, { encrypted, group });
  return c.json({ success: true, message: `Setting "${key}" saved` });
});

// ── DELETE /settings/:key ────────────────────────────
settings.delete("/:key", async (c) => {
  const key = decodeURIComponent(c.req.param("key"));
  await settingsService.delete(key);
  return c.json({ success: true, message: `Setting "${key}" deleted` });
});

export default settings;
