package com.notificationbridge.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class UploadStatus {
    PENDING,
    FAILED
}

/**
 * Room is used purely as an offline transit queue (not a permanent local log) - rows are
 * deleted once the backend has acknowledged them, since the dashboard is the source of truth
 * for display.
 */
@Entity(tableName = "queued_notifications")
data class QueuedNotificationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val clientId: String,
    val appName: String,
    val packageName: String,
    val title: String?,
    val message: String?,
    val timestamp: String,
    val notificationKey: String?,
    val status: UploadStatus = UploadStatus.PENDING,
    val attemptCount: Int = 0,
    val createdAtMillis: Long
)
