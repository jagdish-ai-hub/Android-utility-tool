-- Notification Bridge — Turso (SQLite) schema
-- Source of truth. Apply with: turso db shell <db-name> < db/schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE,
  nickname TEXT,
  manufacturer TEXT,
  model TEXT,
  android_version TEXT,
  app_version TEXT,
  battery INTEGER,
  last_seen TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_devices_uuid ON devices(uuid);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  app_name TEXT NOT NULL,
  package_name TEXT NOT NULL,
  title TEXT,
  message TEXT,
  otp TEXT,
  is_otp INTEGER NOT NULL DEFAULT 0,
  notification_key TEXT,
  timestamp TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(device_id, client_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_device_ts ON notifications(device_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_otp ON notifications(is_otp, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_package ON notifications(device_id, package_name);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  package_name TEXT NOT NULL,
  app_name TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  otp_only INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(device_id, package_name)
);

CREATE INDEX IF NOT EXISTS idx_settings_device ON settings(device_id);

CREATE TABLE IF NOT EXISTS retention (
  device_id INTEGER PRIMARY KEY REFERENCES devices(id) ON DELETE CASCADE,
  delete_after_hours INTEGER,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS request_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket_key TEXT NOT NULL,
  route TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_request_log_bucket_time ON request_log(bucket_key, created_at);
