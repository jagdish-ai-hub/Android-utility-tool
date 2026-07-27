import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed, ApiError } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { upsertRetentionSchema, parseBody } from "../_lib/validation";
import { stringParam } from "../_lib/query";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "retention",
      windowSeconds: 60,
      maxRequests: 120,
    });

    if (req.method === "GET") {
      const deviceIdParam = stringParam(req.query.deviceId);
      if (!deviceIdParam) throw new ApiError("VALIDATION_ERROR", "deviceId query param is required");
      const deviceId = Number(deviceIdParam);

      const db = getDb();
      const result = await db.execute({
        sql: "SELECT device_id, delete_after_hours FROM retention WHERE device_id = ? LIMIT 1",
        args: [deviceId],
      });

      const row = result.rows[0];
      res.status(200).json({
        deviceId,
        deleteAfterHours: row ? (row.delete_after_hours == null ? null : Number(row.delete_after_hours)) : null,
      });
      return;
    }

    if (req.method === "PUT") {
      const body = parseBody(req, upsertRetentionSchema);
      const db = getDb();

      await db.execute({
        sql: `INSERT INTO retention (device_id, delete_after_hours, updated_at)
              VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
              ON CONFLICT(device_id) DO UPDATE SET
                delete_after_hours = excluded.delete_after_hours,
                updated_at = excluded.updated_at`,
        args: [body.deviceId, body.deleteAfterHours],
      });

      res.status(200).json({ deviceId: body.deviceId, deleteAfterHours: body.deleteAfterHours });
      return;
    }

    methodNotAllowed(res, ["GET", "PUT"]);
  } catch (err) {
    sendError(res, err);
  }
}
