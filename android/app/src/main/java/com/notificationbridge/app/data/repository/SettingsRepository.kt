package com.notificationbridge.app.data.repository

interface SettingsRepository {
    /** Loads the Room-cached settings into the fast in-memory map. Call on process/service start. */
    suspend fun loadCacheIntoMemory()

    /** Pulls the latest settings from the backend and refreshes both Room and the in-memory map. */
    suspend fun syncFromBackend(): Result<Unit>

    /** Synchronous, in-memory lookup safe to call from NotificationListenerService.onNotificationPosted.
     *  Fails open (true) for packages never seen in settings, so nothing is silently dropped before
     *  the owner has configured anything. */
    fun isEnabled(packageName: String): Boolean

    fun isOtpOnly(packageName: String): Boolean
}
