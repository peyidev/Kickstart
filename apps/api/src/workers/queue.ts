import { Queue } from "bullmq";
import { bullConnection } from "../lib/redis.js";

// ── Define your queues here ──────────────────────────
// Each queue handles a different type of background job.

export const emailQueue = new Queue("email", { connection: bullConnection });
export const cleanupQueue = new Queue("cleanup", { connection: bullConnection });

// Add more queues as needed:
// export const webhookQueue = new Queue("webhook", { connection: bullConnection });

// Helper to get a queue by name (used by the trigger endpoint)
const queues: Record<string, Queue> = {
  email: emailQueue,
  cleanup: cleanupQueue,
};

export function getQueue(name: string): Queue | undefined {
  return queues[name];
}
