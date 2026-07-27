package com.notificationbridge.app.data.repository

import android.util.Log
import com.notificationbridge.app.data.datastore.DeviceIdentityDataStore
import com.notificationbridge.app.data.local.dao.NotificationQueueDao
import com.notificationbridge.app.data.local.entity.QueuedNotificationEntity
import com.notificationbridge.app.data.local.entity.UploadStatus
import com.notificationbridge.app.data.remote.ApiService
import com.notificationbridge.app.data.remote.dto.IngestNotificationsRequest
import com.notificationbridge.app.data.remote.dto.NotificationItemDto
import com.notificationbridge.app.notification.CapturedNotification
import com.notificationbridge.app.util.Constants
import com.notificationbridge.app.util.DeviceInfoProvider
import retrofit2.HttpException
import java.io.IOException
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

private const val TAG = "NotificationRepository"

@Singleton
class NotificationRepositoryImpl @Inject constructor(
    private val dao: NotificationQueueDao,
    private val apiService: ApiService,
    private val deviceInfoProvider: DeviceInfoProvider,
    private val deviceIdentityDataStore: DeviceIdentityDataStore
) : NotificationRepository {

    override suspend fun enqueue(notification: CapturedNotification) {
        val entity = QueuedNotificationEntity(
            clientId = UUID.randomUUID().toString(),
            appName = notification.appName,
            packageName = notification.packageName,
            title = notification.title,
            message = notification.message,
            timestamp = notification.timestamp,
            notificationKey = notification.notificationKey,
            createdAtMillis = System.currentTimeMillis()
        )
        dao.insert(entity)
        dao.trimOldest(Constants.MAX_QUEUED_ROWS)
        Log.d(TAG, "Notification queued: ${notification.packageName}")
    }

    override suspend fun flushBatch(): FlushResult {
        val batch = dao.getBatch(limit = Constants.UPLOAD_BATCH_SIZE)
        if (batch.isEmpty()) return FlushResult.Empty

        val items = batch.map {
            NotificationItemDto(
                clientId = it.clientId,
                appName = it.appName,
                packageName = it.packageName,
                title = it.title,
                message = it.message,
                timestamp = it.timestamp,
                notificationKey = it.notificationKey
            )
        }

        return try {
            val response = apiService.uploadNotifications(
                IngestNotificationsRequest(battery = deviceInfoProvider.currentBatteryPercent(), notifications = items)
            )
            dao.deleteByIds(batch.map { it.id })
            deviceIdentityDataStore.setLastSyncTimeMillis(System.currentTimeMillis())
            deviceIdentityDataStore.setLastUploadError(null)
            Log.i(TAG, "Upload success: accepted=${response.accepted} duplicates=${response.duplicates}")
            FlushResult.Uploaded
        } catch (e: HttpException) {
            if (e.code() in 400..499) {
                Log.w(TAG, "Upload rejected (${e.code()}), bumping attempt count for ${batch.size} rows")
                batch.forEach { row ->
                    dao.incrementAttempt(row.id)
                    if (row.attemptCount + 1 >= Constants.MAX_UPLOAD_ATTEMPTS) {
                        dao.setStatus(row.id, UploadStatus.FAILED)
                    }
                }
                deviceIdentityDataStore.setLastUploadError("Server rejected upload (${e.code()})")
                FlushResult.Rejected
            } else {
                Log.w(TAG, "Upload failed with server error ${e.code()}, will retry")
                deviceIdentityDataStore.setLastUploadError("Server error (${e.code()})")
                FlushResult.RetryNeeded
            }
        } catch (e: IOException) {
            Log.w(TAG, "Upload failed, network error: ${e.message}")
            deviceIdentityDataStore.setLastUploadError("Network error")
            FlushResult.RetryNeeded
        } catch (e: Exception) {
            // Catches anything unexpected (e.g. a malformed response body failing Gson parsing)
            // so it goes through the same retry/backoff bookkeeping instead of crashing the worker.
            Log.e(TAG, "Upload failed unexpectedly: ${e.message}", e)
            deviceIdentityDataStore.setLastUploadError("Unexpected error: ${e.message}")
            FlushResult.RetryNeeded
        }
    }
}
