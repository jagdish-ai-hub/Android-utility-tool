package com.notificationbridge.app.util

import android.content.Context
import android.os.BatteryManager
import android.os.Build
import com.notificationbridge.app.BuildConfig
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DeviceInfoProvider @Inject constructor(
    @ApplicationContext private val context: Context
) {
    val manufacturer: String get() = Build.MANUFACTURER
    val model: String get() = Build.MODEL
    val androidVersion: String get() = Build.VERSION.RELEASE
    val appVersion: String get() = BuildConfig.VERSION_NAME

    /** Sampled fresh on each call rather than cached, since it changes constantly. */
    fun currentBatteryPercent(): Int? {
        val batteryManager = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager ?: return null
        val level = batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        return if (level in 0..100) level else null
    }
}
