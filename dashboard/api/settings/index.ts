import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed, ApiError } from "../_lib/http";
import { requireDeviceAuth, requireDashboardAuth, getClientIp } from "../_lib/auth";
import { enforceRateLimit } from "../_lib/ratelimit";
import { upsertSettingSchema, parseBody } from "../_lib/validation";
import { stringParam } from "../_lib/query";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === "GET") {
      await handleGet(req, res);
      return;
    }
    if (req.method === "PUT") {
      await handlePut(req, res);
      return;
    }
    methodNotAllowed(res, ["GET", "PUT"]);
  } catch (err) {
    sendError(res, err);
  }
}

async function handleGet(req: VercelRequest, res: VercelResponse) {
  // Devices authenticate via X-Device-UUID; the dashboard authenticates via bearer key.
  // Whichever header is present determines which scheme is enforced, but device auth
  // always wins and ignores any client-supplied deviceId to prevent spoofing.
  const deviceUuidHeader = req.headers["x-device-uuid"];
  let deviceId: number;

  if (deviceUuidHeader) {
    const device = await requireDeviceAuth(req);
    deviceId = device.id;
    await enforceRateLimit({
      bucketKey: `device:${device.uuid}`,
      route: "settings.get",
      windowSeconds: 60,
      maxRequests: 30,
    });
  } else {
    requireDashboardAuth(req);
    await enforceRateLimit({
      bucketKey: `ip:${getClientIp(req)}`,
      route: "settings.get",
      windowSeconds: 60,
      maxRequests: 120,
    });
    const deviceIdParam = stringParam(req.query.deviceId);
    if (!deviceIdParam) throw new ApiError("VALIDATION_ERROR", "deviceId query param is required");
    deviceId = Number(deviceIdParam);
  }

  const db = getDb();

  // Union: apps already seen in notifications for this device (default enabled/not-otp-only)
  // with any explicit settings rows (which take precedence). This lets the dashboard show
  // apps to toggle without needing QUERY_ALL_PACKAGES on the device.
  const result = await db.execute({
    sql: `SELECT
            seen.package_name,
            COALESCE(s.app_name, seen.app_name) as app_name,
            COALESCE(s.enabled, 1) as enabled,
            COALESCE(s.otp_only, 0) as otp_only
          FROM (
            SELECT DISTINCT package_name, app_name FROM notifications WHERE device_id = ?
            UNION
            SELECT package_name, app_name FROM settings WHERE device_id = ?
          ) seen
          LEFT JOIN settings s ON s.device_id = ? AND s.package_name = seen.package_name
          GROUP BY seen.package_name
          ORDER BY app_name`,
    args: [deviceId, deviceId, deviceId],
  });

  res.status(200).json({
    apps: result.rows.map((row) => ({
      packageName: String(row.package_name),
      appName: row.app_name == null ? null : String(row.app_name),
      enabled: Number(row.enabled) === 1,
      otpOnly: Number(row.otp_only) === 1,
    })),
    defaultEnabled: true,
  });
}

async function handlePut(req: VercelRequest, res: VercelResponse) {
  requireDashboardAuth(req);
  await enforceRateLimit({
    bucketKey: `ip:${getClientIp(req)}`,
    route: "settings.put",
    windowSeconds: 60,
    maxRequests: 120,
  });

  const body = parseBody(req, upsertSettingSchema);
  const db = getDb();

  await db.execute({
    sql: `INSERT INTO settings (device_id, package_name, app_name, enabled, otp_only, updated_at)
          VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
          ON CONFLICT(device_id, package_name) DO UPDATE SET
            app_name = COALESCE(excluded.app_name, settings.app_name),
            enabled = excluded.enabled,
            otp_only = excluded.otp_only,
            updated_at = excluded.updated_at`,
    args: [body.deviceId, body.packageName, body.appName ?? null, body.enabled ? 1 : 0, body.otpOnly ? 1 : 0],
  });

  res.status(200).json({
    deviceId: body.deviceId,
    packageName: body.packageName,
    appName: body.appName ?? null,
    enabled: body.enabled,
    otpOnly: body.otpOnly,
  });
}
