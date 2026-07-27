import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { requireDeviceAuth, requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { ingestNotificationsSchema, parseBody } from "../_lib/validation";
import { extractOtp } from "../_lib/otp";
import { serializeNotification } from "../_lib/serialize";
import { stringParam, buildNotificationFilters } from "../_lib/query";

const MAX_PAGE_SIZE = 200;
const DEFAULT_PAGE_SIZE = 50;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === "POST") {
      await handleIngest(req, res);
      return;
    }
    if (req.method === "GET") {
      await handleList(req, res);
      return;
    }
    methodNotAllowed(res, ["GET", "POST"]);
  } catch (err) {
    sendError(res, err);
  }
}

async function handleIngest(req: VercelRequest, res: VercelResponse) {
  const device = await requireDeviceAuth(req);

  await enforceRateLimit({
    bucketKey: `device:${device.uuid}`,
    route: "notifications.ingest",
    windowSeconds: 60,
    maxRequests: 60,
  });

  const body = parseBody(req, ingestNotificationsSchema);
  const db = getDb();

  if (body.battery != null) {
    await db.execute({
      sql: "UPDATE devices SET battery = ?, last_seen = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
      args: [body.battery, device.id],
    });
  } else {
    await db.execute({
      sql: "UPDATE devices SET last_seen = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
      args: [device.id],
    });
  }

  let accepted = 0;
  let duplicates = 0;

  for (const item of body.notifications) {
    const { isOtp, otp } = extractOtp(item.title, item.message);
    const result = await db.execute({
      sql: `INSERT INTO notifications
              (device_id, client_id, app_name, package_name, title, message, otp, is_otp, notification_key, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(device_id, client_id) DO NOTHING`,
      args: [
        device.id,
        item.clientId,
        item.appName,
        item.packageName,
        item.title ?? null,
        item.message ?? null,
        otp,
        isOtp ? 1 : 0,
        item.notificationKey ?? null,
        item.timestamp,
      ],
    });
    if (result.rowsAffected > 0) {
      accepted += 1;
    } else {
      duplicates += 1;
    }
  }

  res.status(200).json({
    accepted,
    duplicates,
    deviceStatus: { lastSeen: new Date().toISOString() },
  });
}

async function handleList(req: VercelRequest, res: VercelResponse) {
  requireDashboardAuth(req);
  await enforceRateLimit({
    bucketKey: `ip:${getClientIp(req)}`,
    route: "notifications.list",
    windowSeconds: 60,
    maxRequests: 120,
  });

  const page = Math.max(1, Number(stringParam(req.query.page)) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(stringParam(req.query.pageSize)) || DEFAULT_PAGE_SIZE));

  const { whereClause, args } = buildNotificationFilters(req);
  const db = getDb();

  const countResult = await db.execute({
    sql: `SELECT COUNT(*) as total FROM notifications ${whereClause}`,
    args,
  });
  const total = Number(countResult.rows[0]?.total ?? 0);

  const listResult = await db.execute({
    sql: `SELECT * FROM notifications ${whereClause} ORDER BY timestamp DESC LIMIT ? OFFSET ?`,
    args: [...args, pageSize, (page - 1) * pageSize],
  });

  res.status(200).json({
    items: listResult.rows.map(serializeNotification),
    page,
    pageSize,
    total,
  });
}
