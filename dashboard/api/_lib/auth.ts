import type { VercelRequest } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { getDb } from "./db";
import { ApiError } from "./http";

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export interface DeviceRow {
  id: number;
  uuid: string;
  nickname: string | null;
}

function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Resolves the calling Android device from the X-Device-UUID header. Throws 401 if missing/invalid/unknown. */
export async function requireDeviceAuth(req: VercelRequest): Promise<DeviceRow> {
  const uuid = header(req, "x-device-uuid");
  if (!uuid || !UUID_RE.test(uuid)) {
    throw new ApiError("UNAUTHORIZED", "Missing or invalid X-Device-UUID header");
  }

  const db = getDb();
  const result = await db.execute({
    sql: "SELECT id, uuid, nickname FROM devices WHERE uuid = ? LIMIT 1",
    args: [uuid],
  });

  const row = result.rows[0];
  if (!row) {
    throw new ApiError("UNAUTHORIZED", "Unknown device. Register first via POST /api/devices/register");
  }

  return { id: Number(row.id), uuid: String(row.uuid), nickname: row.nickname == null ? null : String(row.nickname) };
}

/** Validates the dashboard's shared-secret bearer token. Throws 401 if missing/invalid. */
export function requireDashboardAuth(req: VercelRequest): void {
  const expected = process.env.DASHBOARD_API_KEY;
  if (!expected) {
    throw new ApiError("INTERNAL", "DASHBOARD_API_KEY is not configured on the server");
  }

  const authHeader = header(req, "authorization") || "";
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token || !constantTimeEquals(token, expected)) {
    throw new ApiError("UNAUTHORIZED", "Invalid or missing dashboard access key");
  }
}

/** Validates the Vercel Cron shared secret. Throws 401 if missing/invalid. */
export function requireCronAuth(req: VercelRequest): void {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    throw new ApiError("INTERNAL", "CRON_SECRET is not configured on the server");
  }

  const authHeader = header(req, "authorization") || "";
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token || !constantTimeEquals(token, expected)) {
    throw new ApiError("UNAUTHORIZED", "Invalid or missing cron secret");
  }
}

export function getClientIp(req: VercelRequest): string {
  const forwarded = header(req, "x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}
