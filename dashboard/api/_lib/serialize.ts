import type { Row } from "@libsql/client";

const ONLINE_WINDOW_MINUTES = 10;

export interface DeviceJson {
  id: number;
  uuid: string;
  nickname: string | null;
  manufacturer: string | null;
  model: string | null;
  androidVersion: string | null;
  appVersion: string | null;
  battery: number | null;
  lastSeen: string | null;
  online: boolean;
  totalNotifications: number;
  todayNotifications: number;
  createdAt: string;
}

export function serializeDevice(row: Row): DeviceJson {
  const lastSeen = row.last_seen == null ? null : String(row.last_seen);
  const online = lastSeen != null && isWithinMinutes(lastSeen, ONLINE_WINDOW_MINUTES);

  return {
    id: Number(row.id),
    uuid: String(row.uuid),
    nickname: row.nickname == null ? null : String(row.nickname),
    manufacturer: row.manufacturer == null ? null : String(row.manufacturer),
    model: row.model == null ? null : String(row.model),
    androidVersion: row.android_version == null ? null : String(row.android_version),
    appVersion: row.app_version == null ? null : String(row.app_version),
    battery: row.battery == null ? null : Number(row.battery),
    lastSeen,
    online,
    totalNotifications: Number(row.total_notifications ?? 0),
    todayNotifications: Number(row.today_notifications ?? 0),
    createdAt: String(row.created_at),
  };
}

function isWithinMinutes(iso: string, minutes: number): boolean {
  const ts = Date.parse(iso.endsWith("Z") ? iso : `${iso}Z`);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= minutes * 60 * 1000;
}

export interface NotificationJson {
  id: number;
  deviceId: number;
  appName: string;
  packageName: string;
  title: string | null;
  message: string | null;
  otp: string | null;
  isOtp: boolean;
  timestamp: string;
  createdAt: string;
}

export function serializeNotification(row: Row): NotificationJson {
  return {
    id: Number(row.id),
    deviceId: Number(row.device_id),
    appName: String(row.app_name),
    packageName: String(row.package_name),
    title: row.title == null ? null : String(row.title),
    message: row.message == null ? null : String(row.message),
    otp: row.otp == null ? null : String(row.otp),
    isOtp: Number(row.is_otp) === 1,
    timestamp: String(row.timestamp),
    createdAt: String(row.created_at),
  };
}
