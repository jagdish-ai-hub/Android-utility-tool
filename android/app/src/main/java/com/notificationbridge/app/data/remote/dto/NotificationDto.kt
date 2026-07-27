package com.notificationbridge.app.data.remote.dto

data class NotificationItemDto(
    val clientId: String,
    val appName: String,
    val packageName: String,
    val title: String?,
    val message: String?,
    val timestamp: String,
    val notificationKey: String?
)

data class IngestNotificationsRequest(
    val battery: Int?,
    val notifications: List<NotificationItemDto>
)

data class DeviceStatusDto(
    val lastSeen: String
)

data class IngestNotificationsResponse(
    val accepted: Int,
    val duplicates: Int,
    val deviceStatus: DeviceStatusDto
)
