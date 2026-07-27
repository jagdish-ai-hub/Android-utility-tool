package com.notificationbridge.app.ui

enum class ServerStatus {
    UNKNOWN,
    OK,
    ERROR
}

data class HomeUiState(
    val notificationAccessGranted: Boolean = false,
    val serverStatus: ServerStatus = ServerStatus.UNKNOWN,
    val serverStatusMessage: String? = null,
    val deviceName: String? = null,
    val deviceId: String = "",
    val lastSyncTimeMillis: Long? = null
)
