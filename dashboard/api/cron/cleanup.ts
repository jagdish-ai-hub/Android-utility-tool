import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { requireCronAuth } from "../_lib/auth";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "GET" && req.method !== "POST") {
      methodNotAllowed(res, ["GET", "POST"]);
      return;
    }

    requireCronAuth(req);

    const db = getDb();

    const retentionRows = await db.execute(
      "SELECT device_id, delete_after_hours FROM retention WHERE delete_after_hours IS NOT NULL"
    );

    let deletedNotifications = 0;
    for (const row of retentionRows.rows) {
      const deviceId = Number(row.device_id);
      const hours = Number(row.delete_after_hours);
      const result = await db.execute({
        sql: `DELETE FROM notifications
              WHERE device_id = ? AND timestamp < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)`,
        args: [deviceId, `-${hours} hours`],
      });
      deletedNotifications += result.rowsAffected;
    }

    const prunedResult = await db.execute(
      "DELETE FROM request_log WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')"
    );

    res.status(200).json({
      deletedNotifications,
      prunedRateLimitRows: prunedResult.rowsAffected,
    });
  } catch (err) {
    sendError(res, err);
  }
}
