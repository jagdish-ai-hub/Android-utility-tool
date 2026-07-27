package com.notificationbridge.app.data.repository

import com.notificationbridge.app.notification.CapturedNotification

interface NotificationRepository {
    /** Persists a captured notification to the offline queue. Never throws. */
    suspend fun enqueue(notification: CapturedNotification)

    /** Uploads a single batch (up to Constants.UPLOAD_BATCH_SIZE rows) from the offline queue. */
    suspend fun flushBatch(): FlushResult
}
