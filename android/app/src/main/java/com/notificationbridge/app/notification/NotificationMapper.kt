package com.notificationbridge.app.notification

import android.content.Context
import android.content.pm.PackageManager
import android.service.notification.StatusBarNotification
import dagger.hilt.android.qualifiers.ApplicationContext
import java.time.Instant
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class NotificationMapper @Inject constructor(
    @ApplicationContext private val context: Context
) {
    /** Returns null for notifications with no meaningful text content (e.g. media controls, progress bars). */
    fun map(sbn: StatusBarNotification): CapturedNotification? {
        val extras = sbn.notification.extras
        val title = extras.getCharSequence(android.app.Notification.EXTRA_TITLE)?.toString()?.trim()
        val text = extras.getCharSequence(android.app.Notification.EXTRA_TEXT)?.toString()?.trim()
            ?: extras.getCharSequence(android.app.Notification.EXTRA_BIG_TEXT)?.toString()?.trim()

        if (title.isNullOrBlank() && text.isNullOrBlank()) return null

        return CapturedNotification(
            appName = resolveAppName(sbn.packageName),
            packageName = sbn.packageName,
            title = title,
            message = text,
            timestamp = Instant.ofEpochMilli(sbn.postTime).toString(),
            notificationKey = sbn.key
        )
    }

    private fun resolveAppName(packageName: String): String {
        val pm = context.packageManager
        return try {
            val appInfo = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(appInfo).toString()
        } catch (e: PackageManager.NameNotFoundException) {
            packageName
        }
    }
}
