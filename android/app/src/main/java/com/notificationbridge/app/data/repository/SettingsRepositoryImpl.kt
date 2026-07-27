package com.notificationbridge.app.data.repository

import android.util.Log
import com.notificationbridge.app.data.datastore.DeviceIdentityDataStore
import com.notificationbridge.app.data.local.dao.AppSettingsCacheDao
import com.notificationbridge.app.data.local.entity.AppSettingCacheEntity
import com.notificationbridge.app.data.remote.ApiService
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import javax.inject.Inject
import javax.inject.Singleton

private const val TAG = "SettingsRepository"

@Singleton
class SettingsRepositoryImpl @Inject constructor(
    private val dao: AppSettingsCacheDao,
    private val apiService: ApiService,
    private val deviceIdentityDataStore: DeviceIdentityDataStore
) : SettingsRepository {

    private val inMemoryCache = ConcurrentHashMap<String, AppSettingCacheEntity>()

    // Fail-open (true) until the first sync/cache-load has actually run, so nothing is
    // silently dropped before the owner has configured anything.
    private val defaultEnabled = AtomicBoolean(true)

    override suspend fun loadCacheIntoMemory() {
        val rows = dao.getAll()
        inMemoryCache.clear()
        rows.forEach { inMemoryCache[it.packageName] = it }
        defaultEnabled.set(deviceIdentityDataStore.getSettingsDefaultEnabled())
        Log.d(TAG, "Loaded ${rows.size} cached app settings into memory (defaultEnabled=${defaultEnabled.get()})")
    }

    override suspend fun syncFromBackend(): Result<Unit> = runCatching {
        val response = apiService.getSettings()
        val entities = response.apps.map {
            AppSettingCacheEntity(
                packageName = it.packageName,
                appName = it.appName,
                enabled = it.enabled,
                otpOnly = it.otpOnly,
                syncedAtMillis = System.currentTimeMillis()
            )
        }
        dao.replaceAll(entities)
        deviceIdentityDataStore.setSettingsDefaultEnabled(response.defaultEnabled)
        loadCacheIntoMemory()
        Log.i(TAG, "Settings synced: ${entities.size} apps, defaultEnabled=${response.defaultEnabled}")
    }.onFailure {
        Log.w(TAG, "Settings sync failed: ${it.message}")
    }

    override fun isEnabled(packageName: String): Boolean = inMemoryCache[packageName]?.enabled ?: defaultEnabled.get()

    override fun isOtpOnly(packageName: String): Boolean = inMemoryCache[packageName]?.otpOnly ?: false
}
