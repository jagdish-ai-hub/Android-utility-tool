import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";
import { useDevices } from "../hooks/useDevices";
import { deleteNotification, exportNotificationsCsv } from "../api/notifications";
import { FilterBar } from "../components/FilterBar";
import { NotificationTable } from "../components/NotificationTable";
import type { NotificationFilters } from "../types";

const PAGE_SIZE = 50;

export function NotificationsPage() {
  const [searchParams] = useSearchParams();
  const initialDeviceId = searchParams.get("deviceId");

  const [filters, setFilters] = useState<NotificationFilters>({
    page: 1,
    pageSize: PAGE_SIZE,
    deviceId: initialDeviceId ? Number(initialDeviceId) : undefined,
  });
  const [exporting, setExporting] = useState(false);

  const { data, loading, error, refetch } = useNotifications(filters);
  const { data: devices } = useDevices();

  const totalPages = useMemo(() => (data ? Math.max(1, Math.ceil(data.total / (filters.pageSize ?? PAGE_SIZE))) : 1), [
    data,
    filters.pageSize,
  ]);

  async function handleDelete(id: number) {
    await deleteNotification(id);
    refetch();
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportNotificationsCsv(filters);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-slate-900">Notifications</h2>
      <p className="mt-1 text-sm text-slate-500">All notifications synced from your devices.</p>

      <div className="mt-4">
        <FilterBar
          filters={filters}
          devices={devices ?? []}
          onChange={setFilters}
          onExport={handleExport}
          exporting={exporting}
        />
      </div>

      {error && <p className="mt-4 text-sm text-red-600">Failed to load notifications: {error.message}</p>}

      <div className="mt-4">
        {loading && !data ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <NotificationTable notifications={data?.items ?? []} onDelete={handleDelete} />
        )}
      </div>

      {data && data.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>
            {data.total} notification{data.total === 1 ? "" : "s"} · page {filters.page ?? 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              className="btn-secondary"
              disabled={(filters.page ?? 1) <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              Previous
            </button>
            <button
              className="btn-secondary"
              disabled={(filters.page ?? 1) >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
