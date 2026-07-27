import { useState } from "react";
import { OtpBadge } from "./StatusBadge";
import { formatDateTime } from "../utils/format";
import type { Notification } from "../types";

interface Props {
  notifications: Notification[];
  onDelete: (id: number) => void;
}

export function NotificationTable({ notifications, onDelete }: Props) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">App</th>
            <th className="px-4 py-3">Title</th>
            <th className="px-4 py-3">Message</th>
            <th className="px-4 py-3">OTP</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {notifications.map((n) => (
            <NotificationRow key={n.id} notification={n} onDelete={onDelete} />
          ))}
          {notifications.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                No notifications match these filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function NotificationRow({ notification, onDelete }: { notification: Notification; onDelete: (id: number) => void }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!notification.otp) return;
    await navigator.clipboard.writeText(notification.otp);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <tr className="hover:bg-slate-50">
      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(notification.timestamp)}</td>
      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{notification.appName}</td>
      <td className="max-w-[200px] truncate px-4 py-3 text-slate-700">{notification.title || "—"}</td>
      <td className="max-w-[320px] truncate px-4 py-3 text-slate-600">{notification.message || "—"}</td>
      <td className="px-4 py-3">
        {notification.isOtp && notification.otp ? (
          <div className="flex items-center gap-2">
            <OtpBadge />
            <span className="font-mono">{notification.otp}</span>
            <button onClick={handleCopy} className="text-xs text-brand-600 hover:underline">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-right">
        <button onClick={() => onDelete(notification.id)} className="text-xs text-red-500 hover:underline">
          Delete
        </button>
      </td>
    </tr>
  );
}
