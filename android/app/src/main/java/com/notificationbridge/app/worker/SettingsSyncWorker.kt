package com.notificationbridge.app.worker

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.notificationbridge.app.data.repository.DeviceRepository
import com.notificationbridge.app.data.repository.SettingsRepository
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject

/** Pulls per-app settings from the backend and sends a device heartbeat (battery, last seen). */
@HiltWorker
class SettingsSyncWorker @AssistedInject constructor(
    @Assisted context: Context,
    @Assisted params: WorkerParameters,
    private val settingsRepository: SettingsRepository,
    private val deviceRepository: DeviceRepository
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        deviceRepository.registerOrHeartbeat()
        val result = settingsRepository.syncFromBackend()
        return if (result.isSuccess) Result.success() else Result.retry()
    }
}
