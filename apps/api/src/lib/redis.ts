import IORedis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

// Shared connection for general use
export const redis = new IORedis(redisUrl, {
  maxRetriesPerRequest: null, // Required by BullMQ
});

// BullMQ needs its own connection config (not a shared instance)
export const bullConnection = {
  host: new URL(redisUrl).hostname,
  port: parseInt(new URL(redisUrl).port || "6379"),
};
