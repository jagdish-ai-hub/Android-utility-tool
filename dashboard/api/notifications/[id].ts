import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed, ApiError } from "../_lib/http";
import { requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "DELETE") {
      methodNotAllowed(res, ["DELETE"]);
      return;
    }

    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "notifications.delete",
      windowSeconds: 60,
      maxRequests: 120,
    });

    const idParam = req.query.id;
    const notificationId = Number(Array.isArray(idParam) ? idParam[0] : idParam);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new ApiError("VALIDATION_ERROR", "Invalid notification id");
    }

    const db = getDb();
    const result = await db.execute({
      sql: "DELETE FROM notifications WHERE id = ?",
      args: [notificationId],
    });

    if (result.rowsAffected === 0) {
      throw new ApiError("NOT_FOUND", "Notification not found");
    }

    res.status(204).end();
  } catch (err) {
    sendError(res, err);
  }
}
