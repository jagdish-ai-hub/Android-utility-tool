import { listDevices } from "../api/devices";
import { usePolling } from "./usePolling";

const POLL_INTERVAL_MS = 8000;

export function useDevices() {
  return usePolling(listDevices, POLL_INTERVAL_MS);
}
