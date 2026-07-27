export interface Device {
  id: number;
  uuid: string;
  nickname: string | null;
  manufacturer: string | null;
  model: string | null;
  androidVersion: string | null;
  appVersion: string | null;
  battery: number | null;
  lastSeen: string | null;
  online: boolean;
  totalNotifications: number;
  todayNotifications: number;
  createdAt: string;
}

export interface Notification {
  id: number;
  deviceId: number;
  appName: string;
  packageName: string;
  title: string | null;
  message: string | null;
  otp: string | null;
  isOtp: boolean;
  timestamp: string;
  createdAt: string;
}

export interface NotificationListResponse {
  items: Notification[];
  page: number;
  pageSize: number;
  total: number;
}

export interface NotificationFilters {
  deviceId?: number;
  q?: string;
  packageName?: string;
  otpOnly?: boolean;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface LatestOtp {
  otp: string;
  appName: string;
  title: string | null;
  message: string | null;
  deviceId: number;
  deviceNickname: string | null;
  timestamp: string;
}

export interface AppSetting {
  packageName: string;
  appName: string | null;
  enabled: boolean;
  otpOnly: boolean;
}

export interface SettingsResponse {
  apps: AppSetting[];
  defaultEnabled: boolean;
}

export interface Retention {
  deviceId: number;
  deleteAfterHours: number | null;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
