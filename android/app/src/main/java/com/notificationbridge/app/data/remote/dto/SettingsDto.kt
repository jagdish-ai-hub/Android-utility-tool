package com.notificationbridge.app.data.remote.dto

data class AppSettingDto(
    val packageName: String,
    val appName: String?,
    val enabled: Boolean,
    val otpOnly: Boolean
)

data class SettingsResponseDto(
    val apps: List<AppSettingDto>,
    val defaultEnabled: Boolean
)
