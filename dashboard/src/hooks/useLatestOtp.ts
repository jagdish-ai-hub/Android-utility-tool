import { useEffect, useRef } from "react";
import { getLatestOtp } from "../api/notifications";
import { usePolling } from "./usePolling";

const POLL_INTERVAL_MS = 5000;

export function useLatestOtp(deviceId?: number) {
  const polling = usePolling(() => getLatestOtp(deviceId), POLL_INTERVAL_MS, [deviceId]);
  const lastNotifiedTimestamp = useRef<string | null>(null);

  useEffect(() => {
    const otp = polling.data;
    if (!otp) return;

    if (lastNotifiedTimestamp.current === null) {
      // First load in this session: remember it, but don't fire a notification for
      // something that may have arrived long before the dashboard was opened.
      lastNotifiedTimestamp.current = otp.timestamp;
      return;
    }

    if (otp.timestamp === lastNotifiedTimestamp.current) return;
    lastNotifiedTimestamp.current = otp.timestamp;

    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(`New OTP: ${otp.otp}`, {
        body: `${otp.appName}${otp.deviceNickname ? ` · ${otp.deviceNickname}` : ""}`,
        tag: "notification-bridge-otp",
      });
    }
  }, [polling.data]);

  return polling;
}

export function requestOtpNotificationPermission(): Promise<NotificationPermission> {
  if (typeof Notification === "undefined") {
    return Promise.resolve("denied");
  }
  return Notification.requestPermission();
}
