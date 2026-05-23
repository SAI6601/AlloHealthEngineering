import { redis } from "./redis";

interface IdempotencyResult {
  statusCode: number;
  body: unknown;
}

/**
 * Checks if a response is cached for the given idempotency key.
 * Returns the cached response if found, null otherwise.
 */
export async function getIdempotentResponse(
  key: string
): Promise<IdempotencyResult | null> {
  try {
    const cached = await redis.get<IdempotencyResult>(`idempotency:${key}`);
    return cached;
  } catch {
    // If Redis is unavailable, proceed without idempotency
    console.warn("Redis unavailable for idempotency check, proceeding without cache");
    return null;
  }
}

/**
 * Stores a response for the given idempotency key.
 * TTL is 24 hours — long enough to cover retries.
 */
export async function setIdempotentResponse(
  key: string,
  statusCode: number,
  body: unknown
): Promise<void> {
  try {
    await redis.set(
      `idempotency:${key}`,
      { statusCode, body },
      { ex: 86400 } // 24 hours
    );
  } catch {
    console.warn("Redis unavailable for idempotency store");
  }
}
