import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { serializeDevice } from "../_lib/serialize";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "GET") {
      methodNotAllowed(res, ["GET"]);
      return;
    }

    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "devices.list",
      windowSeconds: 60,
      maxRequests: 120,
    });

    const db = getDb();
    const result = await db.execute(
      `SELECT
         d.id, d.uuid, d.nickname, d.manufacturer, d.model, d.android_version, d.app_version,
         d.battery, d.last_seen, d.created_at,
         (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id) AS total_notifications,
         (SELECT COUNT(*) FROM notifications n WHERE n.device_id = d.id AND n.created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now')) AS today_notifications
       FROM devices d
       ORDER BY d.last_seen DESC NULLS LAST, d.created_at DESC`
    );

    res.status(200).json(result.rows.map(serializeDevice));
  } catch (err) {
    sendError(res, err);
  }
}
