package com.notificationbridge.app.receiver

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.service.notification.NotificationListenerService
import android.util.Log
import com.notificationbridge.app.notification.NotificationCaptureService
import com.notificationbridge.app.worker.WorkScheduler

private const val TAG = "BootReceiver"

class BootCompletedReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return

        Log.i(TAG, "Boot completed - resuming background work")

        // Re-enqueue periodic settings sync (KEEP policy is idempotent) and drain any
        // notifications that were queued in Room before the reboot.
        WorkScheduler.enqueueSettingsSyncPeriodic(context)
        WorkScheduler.enqueueUpload(context)

        // Defensive nudge: the system usually rebinds listener services automatically, but
        // OEM battery optimizers can prevent that reliably, so ask explicitly too.
        runCatching {
            NotificationListenerService.requestRebind(
                ComponentName(context, NotificationCaptureService::class.java)
            )
        }.onFailure { Log.w(TAG, "requestRebind failed: ${it.message}") }
    }
}
