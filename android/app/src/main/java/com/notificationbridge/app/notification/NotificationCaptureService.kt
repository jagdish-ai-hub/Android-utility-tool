package com.notificationbridge.app.notification

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.notificationbridge.app.data.repository.NotificationRepository
import com.notificationbridge.app.data.repository.SettingsRepository
import com.notificationbridge.app.worker.WorkScheduler
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import javax.inject.Inject

private const val TAG = "NotificationCapture"

@AndroidEntryPoint
class NotificationCaptureService : NotificationListenerService() {

    @Inject lateinit var notificationMapper: NotificationMapper
    @Inject lateinit var notificationRepository: NotificationRepository
    @Inject lateinit var settingsRepository: SettingsRepository

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onListenerConnected() {
        super.onListenerConnected()
        Log.i(TAG, "Notification listener connected")
        serviceScope.launch {
            settingsRepository.loadCacheIntoMemory()
        }
        WorkScheduler.enqueueSettingsSyncOneOff(applicationContext)
        WorkScheduler.enqueueSettingsSyncPeriodic(applicationContext)
        WorkScheduler.enqueueUpload(applicationContext)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName == applicationContext.packageName) return

        val captured = notificationMapper.map(sbn) ?: return

        if (!settingsRepository.isEnabled(captured.packageName)) {
            Log.d(TAG, "Dropping notification from disabled app: ${captured.packageName}")
            return
        }

        val otpResult = OtpExtractor.extract(captured.title, captured.message)

        if (settingsRepository.isOtpOnly(captured.packageName) && !otpResult.isOtp) {
            Log.d(TAG, "Dropping non-OTP notification (otp-only mode): ${captured.packageName}")
            return
        }

        Log.d(TAG, "Notification received: ${captured.packageName} isOtp=${otpResult.isOtp}")

        serviceScope.launch {
            notificationRepository.enqueue(captured)
            WorkScheduler.enqueueUpload(applicationContext)
        }
    }

    // Explicitly ignored per spec - removed notifications are never uploaded or deleted remotely.
    override fun onNotificationRemoved(sbn: StatusBarNotification) = Unit

    override fun onDestroy() {
        super.onDestroy()
        serviceScope.cancel()
    }
}
