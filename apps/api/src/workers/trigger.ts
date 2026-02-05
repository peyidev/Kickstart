import { Hono } from "hono";
import { getQueue } from "./queue.js";
import { jobTriggerSchema } from "@kickstart/shared";

const workerRoutes = new Hono();

/**
 * POST /workers/trigger
 *
 * Securely trigger a background job via HTTP.
 * Protected by API key — use this from cron services, webhooks, etc.
 *
 * Headers:
 *   x-api-key: <WORKER_API_KEY from .env>
 *
 * Body:
 *   { "jobName": "email", "data": { "to": "user@example.com", "subject": "Hello" } }
 */
workerRoutes.post("/trigger", async (c) => {
  // Verify API key
  const apiKey = c.req.header("x-api-key");
  const expectedKey = process.env.WORKER_API_KEY;

  if (!expectedKey || apiKey !== expectedKey) {
    return c.json({ success: false, error: "Invalid API key" }, 401);
  }

  // Parse body
  const body = await c.req.json();
  const parsed = jobTriggerSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.errors[0].message }, 400);
  }

  const { jobName, data } = parsed.data;

  // Find the queue
  const queue = getQueue(jobName);
  if (!queue) {
    return c.json({ success: false, error: `Unknown job: ${jobName}` }, 404);
  }

  // Add job to queue
  const job = await queue.add(jobName, data || {}, {
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
  });

  return c.json({
    success: true,
    data: { jobId: job.id, jobName, status: "queued" },
  }, 202);
});

// ── GET /workers/status ──────────────────────────────
// Check queue health (also secured by API key)
workerRoutes.get("/status", async (c) => {
  const apiKey = c.req.header("x-api-key");
  const expectedKey = process.env.WORKER_API_KEY;

  if (!expectedKey || apiKey !== expectedKey) {
    return c.json({ success: false, error: "Invalid API key" }, 401);
  }

  const queues = ["email", "cleanup"];
  const statuses = await Promise.all(
    queues.map(async (name) => {
      const queue = getQueue(name);
      if (!queue) return { name, error: "not found" };

      const counts = await queue.getJobCounts();
      return { name, ...counts };
    })
  );

  return c.json({ success: true, data: statuses });
});

export default workerRoutes;
