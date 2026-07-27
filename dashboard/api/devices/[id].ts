import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed, ApiError } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { renameDeviceSchema, parseBody } from "../_lib/validation";
import { serializeDevice } from "../_lib/serialize";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "devices.detail",
      windowSeconds: 60,
      maxRequests: 120,
    });

    const idParam = req.query.id;
    const deviceId = Number(Array.isArray(idParam) ? idParam[0] : idParam);
    if (!Number.isInteger(deviceId) || deviceId <= 0) {
      throw new ApiError("VALIDATION_ERROR", "Invalid device id");
    }

    const db = getDb();

    if (req.method === "GET") {
      const result = await db.execute({
        sql: `SELECT
                d.id, d.uuid, d.nickname, d.manufacturer, d.model, d.android_version, d.app_version,
                d.battery, d.last_seen, d.created_at,
                (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id) AS total_notifications,
                (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id AND n.created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now')) AS today_notifications
              FROM devices d WHERE d.id = ? LIMIT 1`,
        args: [deviceId],
      });
      const row = result.rows[0];
      if (!row) throw new ApiError("NOT_FOUND", "Device not found");
      res.status(200).json(serializeDevice(row));
      return;
    }

    if (req.method === "PATCH") {
      const body = parseBody(req, renameDeviceSchema);
      const result = await db.execute({
        sql: "UPDATE devices SET nickname = ? WHERE id = ?",
        args: [body.nickname, deviceId],
      });
      if (result.rowsAffected === 0) throw new ApiError("NOT_FOUND", "Device not found");

      const updated = await db.execute({
        sql: `SELECT
                d.id, d.uuid, d.nickname, d.manufacturer, d.model, d.android_version, d.app_version,
                d.battery, d.last_seen, d.created_at,
                (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id) AS total_notifications,
                (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id AND n.created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now')) AS today_notifications
              FROM devices d WHERE d.id = ? LIMIT 1`,
        args: [deviceId],
      });
      res.status(200).json(serializeDevice(updated.rows[0]));
      return;
    }

    methodNotAllowed(res, ["GET", "PATCH"]);
  } catch (err) {
    sendError(res, err);
  }
}
