package com.notificationbridge.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.notificationbridge.app.data.local.entity.QueuedNotificationEntity
import com.notificationbridge.app.data.local.entity.UploadStatus

@Dao
interface NotificationQueueDao {

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(entity: QueuedNotificationEntity)

    @Query("SELECT * FROM queued_notifications WHERE status = :status ORDER BY createdAtMillis ASC LIMIT :limit")
    suspend fun getBatch(status: UploadStatus = UploadStatus.PENDING, limit: Int): List<QueuedNotificationEntity>

    @Query("DELETE FROM queued_notifications WHERE id IN (:ids)")
    suspend fun deleteByIds(ids: List<Long>)

    @Update
    suspend fun update(entity: QueuedNotificationEntity)

    @Query("UPDATE queued_notifications SET attemptCount = attemptCount + 1 WHERE id = :id")
    suspend fun incrementAttempt(id: Long)

    @Query("UPDATE queued_notifications SET status = :status WHERE id = :id")
    suspend fun setStatus(id: Long, status: UploadStatus)

    @Query("SELECT COUNT(*) FROM queued_notifications WHERE status = :status")
    suspend fun countByStatus(status: UploadStatus = UploadStatus.PENDING): Int

    // Safety valve so a phone offline for a long time doesn't let local storage grow unbounded.
    @Query(
        """DELETE FROM queued_notifications WHERE id IN (
            SELECT id FROM queued_notifications WHERE status = :status ORDER BY createdAtMillis ASC
            LIMIT MAX(0, (SELECT COUNT(*) FROM queued_notifications WHERE status = :status) - :maxRows)
        )"""
    )
    suspend fun trimOldest(maxRows: Int, status: UploadStatus = UploadStatus.PENDING)
}
