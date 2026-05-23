import { Redis } from "@upstash/redis";

// Upstash Redis client — works in edge and serverless environments
// Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in env vars
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});
