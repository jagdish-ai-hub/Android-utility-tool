import { apiRequest } from "./client";
import type { AppSetting, SettingsResponse } from "../types";

export function getSettings(deviceId: number): Promise<SettingsResponse> {
  return apiRequest<SettingsResponse>("/api/settings", { query: { deviceId } });
}

export function updateSetting(
  deviceId: number,
  setting: Pick<AppSetting, "packageName" | "appName" | "enabled" | "otpOnly">
): Promise<AppSetting> {
  return apiRequest<AppSetting>("/api/settings", {
    method: "PUT",
    body: { deviceId, ...setting },
  });
}
