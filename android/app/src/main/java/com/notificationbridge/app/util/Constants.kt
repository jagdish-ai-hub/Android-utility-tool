package com.notificationbridge.app.util

object Constants {
    const val UPLOAD_WORK_NAME = "upload-notifications"
    const val SETTINGS_SYNC_PERIODIC_WORK_NAME = "settings-sync-periodic"
    const val SETTINGS_SYNC_ONE_OFF_WORK_NAME = "settings-sync-one-off"
    const val HEARTBEAT_WORK_NAME = "device-heartbeat"

    const val UPLOAD_BATCH_SIZE = 50
    const val MAX_UPLOAD_ATTEMPTS = 3
    const val MAX_QUEUED_ROWS = 5000

    const val SETTINGS_SYNC_INTERVAL_MINUTES = 15L
}
