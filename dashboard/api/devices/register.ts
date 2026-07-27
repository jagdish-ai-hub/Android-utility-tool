import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../_lib/db";
import { sendError, methodNotAllowed } from "../_lib/http";
import { enforceRateLimit } from "../_lib/ratelimit";
import { registerDeviceSchema, parseBody } from "../_lib/validation";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") {
      methodNotAllowed(res, ["POST"]);
      return;
    }

    const body = parseBody(req, registerDeviceSchema);

    await enforceRateLimit({
      bucketKey: `device:${body.uuid}`,
      route: "devices.register",
      windowSeconds: 60,
      maxRequests: 10,
    });

    const db = getDb();

    await db.execute({
      sql: `INSERT INTO devices (uuid, nickname, manufacturer, model, android_version, app_version, battery, last_seen)
            VALUES (?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
            ON CONFLICT(uuid) DO UPDATE SET
              manufacturer = excluded.manufacturer,
              model = excluded.model,
              android_version = excluded.android_version,
              app_version = excluded.app_version,
              battery = excluded.battery,
              last_seen = excluded.last_seen`,
      args: [
        body.uuid,
        body.nickname ?? body.model ?? "Unnamed device",
        body.manufacturer ?? null,
        body.model ?? null,
        body.androidVersion ?? null,
        body.appVersion ?? null,
        body.battery ?? null,
      ],
    });

    const result = await db.execute({
      sql: "SELECT id, uuid, nickname, created_at FROM devices WHERE uuid = ? LIMIT 1",
      args: [body.uuid],
    });

    const row = result.rows[0];
    res.status(200).json({
      deviceId: Number(row.id),
      uuid: String(row.uuid),
      nickname: row.nickname == null ? null : String(row.nickname),
      createdAt: String(row.created_at),
    });
  } catch (err) {
    sendError(res, err);
  }
}
