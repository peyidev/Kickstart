import { cors } from "hono/cors";

export const corsMiddleware = cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  maxAge: 86400,
});
