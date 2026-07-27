package com.notificationbridge.app.worker

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.notificationbridge.app.data.repository.FlushResult
import com.notificationbridge.app.data.repository.NotificationRepository
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject

/**
 * Drains the offline notification queue, one batch at a time, until it's empty or a
 * network/server error requires a backoff retry.
 */
@HiltWorker
class UploadWorker @AssistedInject constructor(
    @Assisted context: Context,
    @Assisted params: WorkerParameters,
    private val notificationRepository: NotificationRepository
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        while (true) {
            when (notificationRepository.flushBatch()) {
                FlushResult.Empty -> return Result.success()
                FlushResult.Uploaded -> continue
                FlushResult.Rejected -> return Result.success()
                FlushResult.RetryNeeded -> return if (runAttemptCount < 8) Result.retry() else Result.failure()
            }
        }
    }
}
