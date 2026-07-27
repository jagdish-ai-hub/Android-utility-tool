package com.notificationbridge.app.data.repository

import com.notificationbridge.app.data.datastore.DeviceIdentityDataStore
import com.notificationbridge.app.data.remote.ApiService
import com.notificationbridge.app.data.remote.dto.RegisterDeviceRequest
import com.notificationbridge.app.util.DeviceInfoProvider
import kotlinx.coroutines.flow.Flow
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DeviceRepositoryImpl @Inject constructor(
    private val apiService: ApiService,
    private val deviceIdentityDataStore: DeviceIdentityDataStore,
    private val deviceInfoProvider: DeviceInfoProvider
) : DeviceRepository {

    override val deviceNickname: Flow<String?> = deviceIdentityDataStore.nicknameFlow
    override val lastSyncTimeMillis: Flow<Long?> = deviceIdentityDataStore.lastSyncTimeMillisFlow
    override val lastUploadError: Flow<String?> = deviceIdentityDataStore.lastUploadErrorFlow

    override suspend fun getUuid(): String = deviceIdentityDataStore.getOrCreateUuid()

    override suspend fun registerOrHeartbeat(): Result<Unit> = runCatching {
        val uuid = deviceIdentityDataStore.getOrCreateUuid()
        val response = apiService.registerDevice(
            RegisterDeviceRequest(
                uuid = uuid,
                manufacturer = deviceInfoProvider.manufacturer,
                model = deviceInfoProvider.model,
                androidVersion = deviceInfoProvider.androidVersion,
                appVersion = deviceInfoProvider.appVersion,
                battery = deviceInfoProvider.currentBatteryPercent(),
                nickname = null
            )
        )
        deviceIdentityDataStore.setNickname(response.nickname)
        deviceIdentityDataStore.setLastSyncTimeMillis(System.currentTimeMillis())
        deviceIdentityDataStore.setLastUploadError(null)
    }.onFailure { error ->
        deviceIdentityDataStore.setLastUploadError(error.message ?: "Registration failed")
    }
}
