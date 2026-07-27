package com.notificationbridge.app.data.repository

import kotlinx.coroutines.flow.Flow

interface DeviceRepository {
    val deviceNickname: Flow<String?>
    val lastSyncTimeMillis: Flow<Long?>
    val lastUploadError: Flow<String?>

    suspend fun getUuid(): String

    /** Registers the device on first run and upserts its live metadata (battery, versions) afterwards. */
    suspend fun registerOrHeartbeat(): Result<Unit>
}
