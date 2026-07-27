import { z } from "zod";
import type { VercelRequest } from "@vercel/node";
import { ApiError } from "./http";

export const registerDeviceSchema = z.object({
  uuid: z.string().uuid(),
  manufacturer: z.string().max(100).optional().nullable(),
  model: z.string().max(100).optional().nullable(),
  androidVersion: z.string().max(50).optional().nullable(),
  appVersion: z.string().max(50).optional().nullable(),
  battery: z.number().int().min(0).max(100).optional().nullable(),
  nickname: z.string().max(100).optional().nullable(),
});

export const notificationItemSchema = z.object({
  clientId: z.string().min(1).max(200),
  appName: z.string().min(1).max(200),
  packageName: z.string().min(1).max(300),
  title: z.string().max(2000).optional().nullable(),
  message: z.string().max(4000).optional().nullable(),
  timestamp: z.string().min(1).max(50),
  notificationKey: z.string().max(500).optional().nullable(),
});

export const ingestNotificationsSchema = z.object({
  battery: z.number().int().min(0).max(100).optional().nullable(),
  notifications: z.array(notificationItemSchema).min(1).max(100),
});

export const upsertSettingSchema = z.object({
  deviceId: z.number().int().positive(),
  packageName: z.string().min(1).max(300),
  appName: z.string().max(200).optional().nullable(),
  enabled: z.boolean(),
  otpOnly: z.boolean(),
});

export const upsertRetentionSchema = z.object({
  deviceId: z.number().int().positive(),
  deleteAfterHours: z.number().int().positive().max(87600).nullable(),
});

export const renameDeviceSchema = z.object({
  nickname: z.string().min(1).max(100),
});

export function parseBody<T>(req: VercelRequest, schema: z.ZodType<T>): T {
  const raw = req.body;
  const body = typeof raw === "string" ? safeJsonParse(raw) : raw;
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError("VALIDATION_ERROR", result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  return result.data;
}

function safeJsonParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError("VALIDATION_ERROR", "Invalid JSON body");
  }
}
