import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { InValue } from "@libsql/client";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { stringParam } from "../_lib/query";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "GET") {
      methodNotAllowed(res, ["GET"]);
      return;
    }

    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "notifications.latest-otp",
      windowSeconds: 60,
      maxRequests: 240,
    });

    const deviceId = stringParam(req.query.deviceId);
    const db = getDb();

    const args: InValue[] = [];
    let where = "WHERE n.is_otp = 1";
    if (deviceId) {
      where += " AND n.device_id = ?";
      args.push(Number(deviceId));
    }

    const result = await db.execute({
      sql: `SELECT n.otp, n.app_name, n.title, n.message, n.timestamp, d.nickname as device_nickname, d.id as device_id
            FROM notifications n
            JOIN devices d ON d.id = n.device_id
            ${where}
            ORDER BY n.timestamp DESC
            LIMIT 1`,
      args,
    });

    const row = result.rows[0];
    if (!row) {
      res.status(200).json(null);
      return;
    }

    res.status(200).json({
      otp: String(row.otp),
      appName: String(row.app_name),
      title: row.title == null ? null : String(row.title),
      message: row.message == null ? null : String(row.message),
      deviceId: Number(row.device_id),
      deviceNickname: row.device_nickname == null ? null : String(row.device_nickname),
      timestamp: String(row.timestamp),
    });
  } catch (err) {
    sendError(res, err);
  }
}
