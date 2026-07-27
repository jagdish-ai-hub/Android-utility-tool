package com.notificationbridge.app.ui

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import java.text.DateFormat
import java.util.Date

@Composable
fun HomeScreen(viewModel: HomeViewModel) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    // Android gives no callback when notification-access permission changes in Settings,
    // so re-check every time the user returns to this screen.
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.refreshPermissionStatus()
                viewModel.triggerSync()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Scaffold { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "Notification Bridge",
                style = MaterialTheme.typography.titleLarge
            )

            Card(colors = CardDefaults.cardColors()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    StatusRow(
                        label = "Notification Access",
                        value = if (uiState.notificationAccessGranted) "Granted" else "Not granted",
                        color = if (uiState.notificationAccessGranted) StatusColors.ok else StatusColors.error
                    )
                    StatusRow(
                        label = "Server Status",
                        value = when (uiState.serverStatus) {
                            ServerStatus.OK -> "Connected"
                            ServerStatus.ERROR -> uiState.serverStatusMessage ?: "Error"
                            ServerStatus.UNKNOWN -> "Not synced yet"
                        },
                        color = when (uiState.serverStatus) {
                            ServerStatus.OK -> StatusColors.ok
                            ServerStatus.ERROR -> StatusColors.error
                            ServerStatus.UNKNOWN -> StatusColors.neutral
                        }
                    )
                    InfoRow(label = "Device Name", value = uiState.deviceName ?: "Unnamed device")
                    InfoRow(label = "Device ID", value = uiState.deviceId)
                    InfoRow(label = "Last Sync Time", value = formatLastSync(uiState.lastSyncTimeMillis))
                }
            }

            if (!uiState.notificationAccessGranted) {
                Text(
                    text = "Grant notification access so this device can capture and sync notifications.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            Button(
                onClick = {
                    context.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Open Notification Access Settings")
            }
        }
    }
}

@Composable
private fun StatusRow(label: String, value: String, color: Color) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(text = label, style = MaterialTheme.typography.bodyMedium)
        Surface(
            color = color.copy(alpha = 0.15f),
            shape = RoundedCornerShape(999.dp)
        ) {
            Text(
                text = value,
                color = color,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Medium,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
            )
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
        Text(text = value, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
    }
}

private object StatusColors {
    val ok = Color(0xFF16A34A)
    val error = Color(0xFFDC2626)
    val neutral = Color(0xFF64748B)
}

private fun formatLastSync(millis: Long?): String {
    if (millis == null) return "Never"
    return DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(millis))
}
