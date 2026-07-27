import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { buildNotificationFilters } from "../_lib/query";
import { serializeNotification } from "../_lib/serialize";

const EXPORT_ROW_LIMIT = 10000;
const CSV_HEADERS = ["id", "deviceId", "timestamp", "appName", "packageName", "title", "message", "isOtp", "otp"];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "GET") {
      methodNotAllowed(res, ["GET"]);
      return;
    }

    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "notifications.export",
      windowSeconds: 60,
      maxRequests: 20,
    });

    const { whereClause, args } = buildNotificationFilters(req);
    const db = getDb();

    const result = await db.execute({
      sql: `SELECT * FROM notifications ${whereClause} ORDER BY timestamp DESC LIMIT ?`,
      args: [...args, EXPORT_ROW_LIMIT],
    });

    const rows = result.rows.map(serializeNotification);
    const csv = toCsv(rows);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="notifications-${Date.now()}.csv"`);
    res.status(200).send(csv);
  } catch (err) {
    sendError(res, err);
  }
}

function toCsv(rows: ReturnType<typeof serializeNotification>[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        row.deviceId,
        row.timestamp,
        escapeCsv(row.appName),
        escapeCsv(row.packageName),
        escapeCsv(row.title ?? ""),
        escapeCsv(row.message ?? ""),
        row.isOtp ? "true" : "false",
        escapeCsv(row.otp ?? ""),
      ].join(",")
    );
  }
  return lines.join("\n");
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
