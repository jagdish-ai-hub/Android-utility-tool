import type { VercelRequest } from "@vercel/node";
import type { InValue } from "@libsql/client";

export function stringParam(value: unknown): string | undefined {
  if (Array.isArray(value)) return value[0];
  if (typeof value === "string" && value.length > 0) return value;
  return undefined;
}

export interface NotificationFilters {
  whereClause: string;
  args: InValue[];
}

/** Builds a parameterized WHERE clause for the notifications table from shared list/export query params. */
export function buildNotificationFilters(req: VercelRequest): NotificationFilters {
  const deviceIdParam = stringParam(req.query.deviceId);
  const packageName = stringParam(req.query.packageName);
  const otpOnly = stringParam(req.query.otpOnly) === "true";
  const q = stringParam(req.query.q);
  const from = stringParam(req.query.from);
  const to = stringParam(req.query.to);

  const where: string[] = [];
  const args: InValue[] = [];

  if (deviceIdParam) {
    where.push("device_id = ?");
    args.push(Number(deviceIdParam));
  }
  if (packageName) {
    where.push("package_name = ?");
    args.push(packageName);
  }
  if (otpOnly) {
    where.push("is_otp = 1");
  }
  if (q) {
    where.push("(title LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\' OR app_name LIKE ? ESCAPE '\\')");
    const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    args.push(like, like, like);
  }
  if (from) {
    where.push("timestamp >= ?");
    args.push(from);
  }
  if (to) {
    where.push("timestamp <= ?");
    args.push(to);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  return { whereClause, args };
}
