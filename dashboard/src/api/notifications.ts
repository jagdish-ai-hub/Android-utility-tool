import { apiRequest } from "./client";
import type { LatestOtp, NotificationFilters, NotificationListResponse } from "../types";

export function listNotifications(filters: NotificationFilters): Promise<NotificationListResponse> {
  return apiRequest<NotificationListResponse>("/api/notifications", {
    query: {
      deviceId: filters.deviceId,
      q: filters.q,
      packageName: filters.packageName,
      otpOnly: filters.otpOnly,
      from: filters.from,
      to: filters.to,
      page: filters.page,
      pageSize: filters.pageSize,
    },
  });
}

export function deleteNotification(id: number): Promise<void> {
  return apiRequest<void>(`/api/notifications/${id}`, { method: "DELETE" });
}

export function getLatestOtp(deviceId?: number): Promise<LatestOtp | null> {
  return apiRequest<LatestOtp | null>("/api/notifications/latest-otp", { query: { deviceId } });
}

/** Downloads the filtered notifications as a CSV file via an authenticated fetch (auth header can't be
 *  attached to a plain <a href> link, so we fetch a blob and trigger the save ourselves). */
export async function exportNotificationsCsv(filters: NotificationFilters): Promise<void> {
  const csv = await apiRequest<string>("/api/notifications/export", {
    query: {
      deviceId: filters.deviceId,
      q: filters.q,
      packageName: filters.packageName,
      otpOnly: filters.otpOnly,
      from: filters.from,
      to: filters.to,
    },
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `notifications-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
