import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDevices } from "../hooks/useDevices";
import { getSettings, updateSetting } from "../api/settings";
import { getRetention, updateRetention } from "../api/retention";
import type { AppSetting, Retention } from "../types";

const RETENTION_PRESETS: { label: string; hours: number | null }[] = [
  { label: "Never", hours: null },
  { label: "1 hour", hours: 1 },
  { label: "6 hours", hours: 6 },
  { label: "12 hours", hours: 12 },
  { label: "1 day", hours: 24 },
  { label: "3 days", hours: 72 },
  { label: "7 days", hours: 168 },
  { label: "30 days", hours: 720 },
  { label: "90 days", hours: 2160 },
];

export function SettingsPage() {
  const params = useParams<{ deviceId?: string }>();
  const navigate = useNavigate();
  const { data: devices } = useDevices();
  const deviceId = params.deviceId ? Number(params.deviceId) : undefined;

  if (!deviceId) {
    return (
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
        <p className="mt-1 text-sm text-slate-500">Choose a device to configure.</p>
        <div className="card mt-4 max-w-sm p-4">
          <select
            className="input w-full"
            defaultValue=""
            onChange={(e) => e.target.value && navigate(`/settings/${e.target.value}`)}
          >
            <option value="" disabled>
              Select a device…
            </option>
            {devices?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nickname || `Device #${d.id}`}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return <DeviceSettings deviceId={deviceId} />;
}

function DeviceSettings({ deviceId }: { deviceId: number }) {
  const [apps, setApps] = useState<AppSetting[]>([]);
  const [retention, setRetention] = useState<Retention | null>(null);
  const [loading, setLoading] = useState(true);
  const [newPackage, setNewPackage] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [settingsRes, retentionRes] = await Promise.all([getSettings(deviceId), getRetention(deviceId)]);
      setApps(settingsRes.apps);
      setRetention(retentionRes);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId]);

  async function handleToggle(app: AppSetting, field: "enabled" | "otpOnly", value: boolean) {
    const next = { ...app, [field]: value };
    setApps((prev) => prev.map((a) => (a.packageName === app.packageName ? next : a)));
    await updateSetting(deviceId, next);
  }

  async function handleAddPackage(e: FormEvent) {
    e.preventDefault();
    const packageName = newPackage.trim();
    if (!packageName) return;
    await updateSetting(deviceId, { packageName, appName: null, enabled: true, otpOnly: false });
    setNewPackage("");
    load();
  }

  async function handleRetentionChange(hours: number | null) {
    const updated = await updateRetention(deviceId, hours);
    setRetention(updated);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
        <p className="mt-1 text-sm text-slate-500">Per-app upload rules and auto-delete for this device.</p>
      </div>

      <section className="card p-4">
        <h3 className="font-medium text-slate-900">App upload rules</h3>
        <p className="mt-1 text-sm text-slate-500">
          Apps appear here automatically once they send their first notification. Disabled apps are never uploaded.
        </p>

        {loading ? (
          <p className="mt-4 text-sm text-slate-400">Loading…</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {apps.map((app) => (
              <div key={app.packageName} className="flex items-center justify-between gap-4 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-800">{app.appName || app.packageName}</div>
                  <div className="truncate text-xs text-slate-400">{app.packageName}</div>
                </div>
                <div className="flex shrink-0 items-center gap-4 text-sm">
                  <label className="flex items-center gap-1.5 text-slate-600">
                    <input
                      type="checkbox"
                      checked={app.otpOnly}
                      disabled={!app.enabled}
                      onChange={(e) => handleToggle(app, "otpOnly", e.target.checked)}
                    />
                    OTP only
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-600">
                    <input
                      type="checkbox"
                      checked={app.enabled}
                      onChange={(e) => handleToggle(app, "enabled", e.target.checked)}
                    />
                    Enabled
                  </label>
                </div>
              </div>
            ))}
            {apps.length === 0 && <p className="py-4 text-sm text-slate-400">No apps seen yet for this device.</p>}
          </div>
        )}

        <form onSubmit={handleAddPackage} className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
          <input
            className="input flex-1"
            placeholder="Add a package name manually, e.g. com.whatsapp"
            value={newPackage}
            onChange={(e) => setNewPackage(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            Add
          </button>
        </form>
      </section>

      <section className="card p-4">
        <h3 className="font-medium text-slate-900">Auto-delete</h3>
        <p className="mt-1 text-sm text-slate-500">Automatically delete this device's notifications after a set time.</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {RETENTION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => handleRetentionChange(preset.hours)}
              className={
                retention?.deleteAfterHours === preset.hours ? "btn-primary text-xs" : "btn-secondary text-xs"
              }
            >
              {preset.label}
            </button>
          ))}
          <CustomRetentionInput
            active={retention != null && !RETENTION_PRESETS.some((p) => p.hours === retention.deleteAfterHours)}
            value={retention?.deleteAfterHours ?? null}
            onSubmit={handleRetentionChange}
          />
        </div>
      </section>
    </div>
  );
}

function CustomRetentionInput({
  active,
  value,
  onSubmit,
}: {
  active: boolean;
  value: number | null;
  onSubmit: (hours: number) => void;
}) {
  const [hours, setHours] = useState(value ? String(value) : "");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = Number(hours);
    if (Number.isInteger(parsed) && parsed > 0) {
      onSubmit(parsed);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`flex items-center gap-1 rounded-md px-1 ${active ? "ring-2 ring-brand-500" : ""}`}>
      <input
        type="number"
        min={1}
        className="input w-20 text-xs"
        placeholder="Custom h"
        value={hours}
        onChange={(e) => setHours(e.target.value)}
      />
      <button type="submit" className="btn-secondary text-xs">
        Set
      </button>
    </form>
  );
}
