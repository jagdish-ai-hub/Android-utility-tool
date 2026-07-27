import { useState } from "react";
import { useLatestOtp, requestOtpNotificationPermission } from "../hooks/useLatestOtp";
import { formatRelativeTime } from "../utils/format";

export function OtpWidget() {
  const { data: latest, loading } = useLatestOtp();
  const [copied, setCopied] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "denied"
  );

  async function handleCopy() {
    if (!latest) return;
    await navigator.clipboard.writeText(latest.otp);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleEnableAlerts() {
    const permission = await requestOtpNotificationPermission();
    setNotifPermission(permission);
  }

  return (
    <div className="card flex items-center justify-between gap-4 p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-400">
          Latest OTP
          {!loading && !latest && <span className="normal-case text-slate-300">— none yet</span>}
        </div>
        {latest ? (
          <>
            <div className="mt-1 font-mono text-3xl font-bold tracking-widest text-slate-900">{latest.otp}</div>
            <div className="mt-1 truncate text-sm text-slate-500">
              {latest.appName}
              {latest.deviceNickname ? ` · ${latest.deviceNickname}` : ""} · {formatRelativeTime(latest.timestamp)}
            </div>
          </>
        ) : (
          <div className="mt-1 text-sm text-slate-400">Waiting for the first OTP notification…</div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {notifPermission !== "granted" && (
          <button onClick={handleEnableAlerts} className="btn-secondary" title="Get a browser notification when a new OTP arrives">
            Enable alerts
          </button>
        )}
        <button onClick={handleCopy} disabled={!latest} className="btn-primary">
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
    </div>
  );
}
