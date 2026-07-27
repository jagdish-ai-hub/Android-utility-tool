import type { Device, NotificationFilters } from "../types";

interface Props {
  filters: NotificationFilters;
  devices: Device[];
  onChange: (filters: NotificationFilters) => void;
  onExport: () => void;
  exporting: boolean;
}

export function FilterBar({ filters, devices, onChange, onExport, exporting }: Props) {
  return (
    <div className="card flex flex-wrap items-end gap-3 p-4">
      <Field label="Search">
        <input
          className="input w-48"
          placeholder="Title, message, app…"
          value={filters.q ?? ""}
          onChange={(e) => onChange({ ...filters, q: e.target.value || undefined, page: 1 })}
        />
      </Field>

      <Field label="Device">
        <select
          className="input"
          value={filters.deviceId ?? ""}
          onChange={(e) => onChange({ ...filters, deviceId: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
        >
          <option value="">All devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nickname || `Device #${d.id}`}
            </option>
          ))}
        </select>
      </Field>

      <Field label="From">
        <input
          type="date"
          className="input"
          value={filters.from ? filters.from.slice(0, 10) : ""}
          onChange={(e) => onChange({ ...filters, from: e.target.value ? `${e.target.value}T00:00:00.000Z` : undefined, page: 1 })}
        />
      </Field>

      <Field label="To">
        <input
          type="date"
          className="input"
          value={filters.to ? filters.to.slice(0, 10) : ""}
          onChange={(e) => onChange({ ...filters, to: e.target.value ? `${e.target.value}T23:59:59.999Z` : undefined, page: 1 })}
        />
      </Field>

      <label className="flex items-center gap-2 pb-1.5 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={filters.otpOnly ?? false}
          onChange={(e) => onChange({ ...filters, otpOnly: e.target.checked || undefined, page: 1 })}
        />
        OTP only
      </label>

      <div className="ml-auto flex gap-2">
        <button className="btn-secondary" onClick={() => onChange({ page: 1 })}>
          Clear filters
        </button>
        <button className="btn-secondary" onClick={onExport} disabled={exporting}>
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      {children}
    </div>
  );
}
