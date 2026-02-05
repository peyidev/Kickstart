import { Worker, Job } from "bullmq";
import { bullConnection } from "../lib/redis.js";

// ── Email Worker ─────────────────────────────────────
// Replace the console.log with your actual email sending logic
// (e.g., SendGrid, Resend, Nodemailer)
const emailWorker = new Worker(
  "email",
  async (job: Job) => {
    console.log(`📧 Processing email job ${job.id}:`, job.data);

    // Simulate email sending
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log(`✅ Email job ${job.id} completed`);
    return { sent: true, to: job.data.to };
  },
  {
    connection: bullConnection,
    concurrency: 5,
  }
);

// ── Cleanup Worker ───────────────────────────────────
// Example: clean up old records, expired sessions, etc.
const cleanupWorker = new Worker(
  "cleanup",
  async (job: Job) => {
    console.log(`🧹 Processing cleanup job ${job.id}:`, job.data);

    // Add your cleanup logic here
    await new Promise((resolve) => setTimeout(resolve, 500));

    console.log(`✅ Cleanup job ${job.id} completed`);
    return { cleaned: true };
  },
  {
    connection: bullConnection,
    concurrency: 1,
  }
);

// ── Error Handling ───────────────────────────────────
[emailWorker, cleanupWorker].forEach((worker) => {
  worker.on("failed", (job, err) => {
    console.error(`❌ Job ${job?.id} in ${worker.name} failed:`, err.message);
  });

  worker.on("completed", (job) => {
    console.log(`✅ Job ${job.id} in ${worker.name} completed`);
  });
});

export { emailWorker, cleanupWorker };
