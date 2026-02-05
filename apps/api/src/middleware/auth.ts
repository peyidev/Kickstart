import { Context, Next } from "hono";
import { verifyToken, type JwtPayload } from "../lib/jwt.js";

// Extend Hono's context to carry the authenticated user
declare module "hono" {
  interface ContextVariableMap {
    user: JwtPayload;
  }
}

/**
 * JWT auth middleware — extracts Bearer token, verifies it,
 * and sets `c.get("user")` for downstream handlers.
 */
export async function authMiddleware(c: Context, next: Next) {
  const header = c.req.header("Authorization");

  if (!header?.startsWith("Bearer ")) {
    return c.json({ success: false, error: "Missing or invalid Authorization header" }, 401);
  }

  try {
    const token = header.slice(7);
    const payload = verifyToken(token);
    c.set("user", payload);
    await next();
  } catch {
    return c.json({ success: false, error: "Invalid or expired token" }, 401);
  }
}

/**
 * Role guard — use after authMiddleware to restrict by role.
 * Usage: app.use("/admin/*", authMiddleware, requireRole("admin"))
 */
export function requireRole(...roles: string[]) {
  return async (c: Context, next: Next) => {
    const user = c.get("user");
    if (!roles.includes(user.role)) {
      return c.json({ success: false, error: "Insufficient permissions" }, 403);
    }
    await next();
  };
}
