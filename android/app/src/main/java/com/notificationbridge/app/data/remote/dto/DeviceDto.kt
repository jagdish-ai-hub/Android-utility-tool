package com.notificationbridge.app.data.remote.dto

data class RegisterDeviceRequest(
    val uuid: String,
    val manufacturer: String?,
    val model: String?,
    val androidVersion: String?,
    val appVersion: String?,
    val battery: Int?,
    val nickname: String?
)

data class RegisterDeviceResponse(
    val deviceId: Long,
    val uuid: String,
    val nickname: String?,
    val createdAt: String
)
