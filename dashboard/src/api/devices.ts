import { apiRequest } from "./client";
import type { Device } from "../types";

export function listDevices(): Promise<Device[]> {
  return apiRequest<Device[]>("/api/devices");
}

export function getDevice(id: number): Promise<Device> {
  return apiRequest<Device>(`/api/devices/${id}`);
}

export function renameDevice(id: number, nickname: string): Promise<Device> {
  return apiRequest<Device>(`/api/devices/${id}`, { method: "PATCH", body: { nickname } });
}
