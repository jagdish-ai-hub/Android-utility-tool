package com.notificationbridge.app.data.repository

import android.util.Log
import com.notificationbridge.app.data.local.dao.AppSettingsCacheDao
import com.notificationbridge.app.data.local.entity.AppSettingCacheEntity
import com.notificationbridge.app.data.remote.ApiService
import java.util.concurrent.ConcurrentHashMap
import javax.inject.Inject
import javax.inject.Singleton

private const val TAG = "SettingsRepository"

@Singleton
class SettingsRepositoryImpl @Inject constructor(
    private val dao: AppSettingsCacheDao,
    private val apiService: ApiService
) : SettingsRepository {

    private val inMemoryCache = ConcurrentHashMap<String, AppSettingCacheEntity>()

    override suspend fun loadCacheIntoMemory() {
        val rows = dao.getAll()
        inMemoryCache.clear()
        rows.forEach { inMemoryCache[it.packageName] = it }
        Log.d(TAG, "Loaded ${rows.size} cached app settings into memory")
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
        loadCacheIntoMemory()
        Log.i(TAG, "Settings synced: ${entities.size} apps")
    }.onFailure {
        Log.w(TAG, "Settings sync failed: ${it.message}")
    }

    override fun isEnabled(packageName: String): Boolean = inMemoryCache[packageName]?.enabled ?: true

    override fun isOtpOnly(packageName: String): Boolean = inMemoryCache[packageName]?.otpOnly ?: false
}
