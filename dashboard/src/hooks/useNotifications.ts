import { useMemo } from "react";
import { listNotifications } from "../api/notifications";
import type { NotificationFilters } from "../types";
import { usePolling } from "./usePolling";

const POLL_INTERVAL_MS = 15000;

export function useNotifications(filters: NotificationFilters) {
  const key = useMemo(() => JSON.stringify(filters), [filters]);
  return usePolling(() => listNotifications(filters), POLL_INTERVAL_MS, [key]);
}
