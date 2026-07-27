import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useDevices } from "../hooks/useDevices";
import { renameDevice } from "../api/devices";
import { OnlineBadge, BatteryBadge } from "../components/StatusBadge";
import { formatRelativeTime } from "../utils/format";
import type { Device } from "../types";

export function DevicesPage() {
  const { data: devices, loading, error, refetch } = useDevices();

  return (
    <div>
      <h2 className="text-xl font-semibold text-slate-900">Devices</h2>
      <p className="mt-1 text-sm text-slate-500">Phones reporting notifications to this dashboard.</p>

      {error && <p className="mt-4 text-sm text-red-600">Failed to load devices: {error.message}</p>}
      {loading && !devices && <p className="mt-4 text-sm text-slate-400">Loading…</p>}
      {devices && devices.length === 0 && (
        <p className="mt-4 text-sm text-slate-400">No devices have registered yet.</p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {devices?.map((device) => (
          <DeviceCard key={device.id} device={device} onRenamed={refetch} />
        ))}
      </div>
    </div>
  );
}

function DeviceCard({ device, onRenamed }: { device: Device; onRenamed: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(device.nickname ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await renameDevice(device.id, name.trim());
      setEditing(false);
      onRenamed();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        {editing ? (
          <form onSubmit={handleSave} className="flex-1">
            <input
              autoFocus
              className="input w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setEditing(false)}
            />
            <div className="mt-2 flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary text-xs">
                Save
              </button>
              <button type="button" onClick={() => setEditing(false)} className="btn-secondary text-xs">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            className="truncate text-left font-semibold text-slate-900 hover:text-brand-700"
            onClick={() => setEditing(true)}
            title="Click to rename"
          >
            {device.nickname || "Unnamed device"}
          </button>
        )}
        <OnlineBadge online={device.online} />
      </div>

      <dl className="mt-3 space-y-1 text-sm text-slate-600">
        <Row label="Manufacturer" value={device.manufacturer ?? "—"} />
        <Row label="Model" value={device.model ?? "—"} />
        <Row label="Android" value={device.androidVersion ?? "—"} />
        <Row label="Battery" value={<BatteryBadge battery={device.battery} />} />
        <Row label="Last seen" value={formatRelativeTime(device.lastSeen)} />
        <Row label="Notifications" value={`${device.totalNotifications} total · ${device.todayNotifications} today`} />
      </dl>

      <div className="mt-4 flex gap-2">
        <Link to={`/notifications?deviceId=${device.id}`} className="btn-secondary text-xs">
          View notifications
        </Link>
        <Link to={`/settings/${device.id}`} className="btn-secondary text-xs">
          Settings
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-400">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
