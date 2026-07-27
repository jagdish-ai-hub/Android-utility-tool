package com.notificationbridge.app.data.local.entity

import androidx.room.Entity

/** Local cache of the per-app settings pulled from the backend, so the listener can
 *  enforce them synchronously without a network round-trip on every notification. */
@Entity(tableName = "app_setting_cache", primaryKeys = ["packageName"])
data class AppSettingCacheEntity(
    val packageName: String,
    val appName: String?,
    val enabled: Boolean,
    val otpOnly: Boolean,
    val syncedAtMillis: Long
)
