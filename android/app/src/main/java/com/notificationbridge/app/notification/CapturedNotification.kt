package com.notificationbridge.app.notification

data class CapturedNotification(
    val appName: String,
    val packageName: String,
    val title: String?,
    val message: String?,
    val timestamp: String,
    val notificationKey: String?
)
