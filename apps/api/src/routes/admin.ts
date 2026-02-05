import { Hono } from "hono";
import { db } from "../lib/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

const admin = new Hono();

// All admin routes require auth + admin role
admin.use("/*", authMiddleware, requireRole("admin"));

// ── GET /admin/users ─────────────────────────────────
admin.get("/users", async (c) => {
  const page = parseInt(c.req.query("page") || "1");
  const pageSize = parseInt(c.req.query("pageSize") || "20");
  const skip = (page - 1) * pageSize;

  const [users, total] = await Promise.all([
    db.user.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true },
    }),
    db.user.count(),
  ]);

  return c.json({
    success: true,
    data: users,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
});

// ── GET /admin/users/:id ─────────────────────────────
admin.get("/users/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true },
  });

  if (!user) return c.json({ success: false, error: "User not found" }, 404);
  return c.json({ success: true, data: user });
});

// ── DELETE /admin/users/:id ──────────────────────────
admin.delete("/users/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  const requestingUser = c.get("user");

  if (requestingUser.userId === id) {
    return c.json({ success: false, error: "Cannot delete your own account" }, 400);
  }

  await db.user.delete({ where: { id } });
  return c.json({ success: true, message: "User deleted" });
});

// ── GET /admin/items ─────────────────────────────────
admin.get("/items", async (c) => {
  const page = parseInt(c.req.query("page") || "1");
  const pageSize = parseInt(c.req.query("pageSize") || "20");
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    db.item.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true } } },
    }),
    db.item.count(),
  ]);

  return c.json({
    success: true,
    data: items,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
});

// ── POST /admin/items ────────────────────────────────
admin.post("/items", async (c) => {
  const body = await c.req.json();
  const user = c.get("user");

  const item = await db.item.create({
    data: {
      title: body.title,
      description: body.description || null,
      status: body.status || "active",
      userId: user.userId,
    },
  });

  return c.json({ success: true, data: item }, 201);
});

// ── DELETE /admin/items/:id ──────────────────────────
admin.delete("/items/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  await db.item.delete({ where: { id } });
  return c.json({ success: true, message: "Item deleted" });
});

// ── GET /admin/stats ─────────────────────────────────
admin.get("/stats", async (c) => {
  const [userCount, itemCount, recentUsers] = await Promise.all([
    db.user.count(),
    db.item.count(),
    db.user.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, createdAt: true },
    }),
  ]);

  return c.json({
    success: true,
    data: { userCount, itemCount, recentUsers },
  });
});

export default admin;
