import { apiRequest } from "./client";
import type { Retention } from "../types";

export function getRetention(deviceId: number): Promise<Retention> {
  return apiRequest<Retention>("/api/retention", { query: { deviceId } });
}

export function updateRetention(deviceId: number, deleteAfterHours: number | null): Promise<Retention> {
  return apiRequest<Retention>("/api/retention", { method: "PUT", body: { deviceId, deleteAfterHours } });
}
