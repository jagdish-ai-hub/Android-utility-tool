package com.notificationbridge.app.ui

import android.content.Context
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.notificationbridge.app.data.repository.DeviceRepository
import com.notificationbridge.app.worker.WorkScheduler
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val deviceRepository: DeviceRepository,
    @ApplicationContext private val context: Context
) : ViewModel() {

    private val notificationAccessGranted = MutableStateFlow(isListenerEnabled(context))
    private val deviceId = MutableStateFlow("")

    val uiState: StateFlow<HomeUiState> = combine(
        deviceRepository.deviceNickname,
        deviceRepository.lastSyncTimeMillis,
        deviceRepository.lastUploadError,
        notificationAccessGranted,
        deviceId
    ) { nickname, lastSync, uploadError, accessGranted, id ->
        HomeUiState(
            notificationAccessGranted = accessGranted,
            serverStatus = when {
                uploadError != null -> ServerStatus.ERROR
                lastSync != null -> ServerStatus.OK
                else -> ServerStatus.UNKNOWN
            },
            serverStatusMessage = uploadError,
            deviceName = nickname,
            deviceId = id,
            lastSyncTimeMillis = lastSync
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), HomeUiState())

    init {
        viewModelScope.launch {
            deviceId.value = deviceRepository.getUuid()
        }
        refreshPermissionStatus()
        triggerSync()
    }

    /** Re-checks notification access. Android gives no callback for this - call from onResume. */
    fun refreshPermissionStatus() {
        notificationAccessGranted.value = isListenerEnabled(context)
    }

    fun triggerSync() {
        viewModelScope.launch {
            deviceRepository.registerOrHeartbeat()
        }
        WorkScheduler.enqueueUpload(context)
        WorkScheduler.enqueueSettingsSyncOneOff(context)
    }

    private fun isListenerEnabled(context: Context): Boolean {
        val enabledPackages = NotificationManagerCompat.getEnabledListenerPackages(context)
        return enabledPackages.contains(context.packageName)
    }
}
