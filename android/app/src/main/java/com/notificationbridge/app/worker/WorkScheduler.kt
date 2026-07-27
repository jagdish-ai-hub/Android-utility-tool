package com.notificationbridge.app.worker

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.notificationbridge.app.util.Constants
import java.util.concurrent.TimeUnit

/** Central place for building/enqueuing WorkManager requests, used by the listener service,
 *  the boot receiver, and the app's own startup path. */
object WorkScheduler {

    private val networkConstraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .build()

    fun enqueueUpload(context: Context) {
        val request = OneTimeWorkRequestBuilder<UploadWorker>()
            .setConstraints(networkConstraints)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, WorkManager.MIN_BACKOFF_MILLIS, TimeUnit.MILLISECONDS)
            .build()
        WorkManager.getInstance(context)
            .enqueueUniqueWork(Constants.UPLOAD_WORK_NAME, ExistingWorkPolicy.APPEND_OR_REPLACE, request)
    }

    fun enqueueSettingsSyncOneOff(context: Context) {
        val request = OneTimeWorkRequestBuilder<SettingsSyncWorker>()
            .setConstraints(networkConstraints)
            .build()
        WorkManager.getInstance(context)
            .enqueueUniqueWork(Constants.SETTINGS_SYNC_ONE_OFF_WORK_NAME, ExistingWorkPolicy.REPLACE, request)
    }

    fun enqueueSettingsSyncPeriodic(context: Context) {
        val request = PeriodicWorkRequestBuilder<SettingsSyncWorker>(
            Constants.SETTINGS_SYNC_INTERVAL_MINUTES, TimeUnit.MINUTES
        )
            .setConstraints(networkConstraints)
            .build()
        WorkManager.getInstance(context)
            .enqueueUniquePeriodicWork(Constants.SETTINGS_SYNC_PERIODIC_WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, request)
    }
}
