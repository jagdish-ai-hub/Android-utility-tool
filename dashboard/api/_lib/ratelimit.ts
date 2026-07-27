import { getDb } from "./db";
import { ApiError } from "./http";

export interface RateLimitOptions {
  bucketKey: string;
  route: string;
  windowSeconds: number;
  maxRequests: number;
}

/**
 * Simple Turso-table-backed sliding window limiter (no Redis needed at this scale).
 * Records one row per request and counts rows for the bucket within the window.
 * Throws ApiError("RATE_LIMITED") when the threshold is exceeded.
 */
export async function enforceRateLimit(opts: RateLimitOptions): Promise<void> {
  const db = getDb();
  const { bucketKey, route, windowSeconds, maxRequests } = opts;

  await db.execute({
    sql: "INSERT INTO request_log (bucket_key, route) VALUES (?, ?)",
    args: [bucketKey, route],
  });

  const result = await db.execute({
    sql: `SELECT COUNT(*) as count FROM request_log
          WHERE bucket_key = ? AND route = ? AND created_at > datetime('now', ?)`,
    args: [bucketKey, route, `-${windowSeconds} seconds`],
  });

  const count = Number(result.rows[0]?.count ?? 0);
  if (count > maxRequests) {
    throw new ApiError("RATE_LIMITED", "Too many requests, slow down");
  }
}
