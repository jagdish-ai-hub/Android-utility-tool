package com.notificationbridge.app.data.datastore

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore by preferencesDataStore(name = "device_identity")

/**
 * Persists the device's self-generated UUID and a couple of small cached fields.
 * The UUID is generated exactly once (store-if-absent) and never regenerated.
 */
@Singleton
class DeviceIdentityDataStore @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private object Keys {
        val UUID_KEY = stringPreferencesKey("device_uuid")
        val NICKNAME_KEY = stringPreferencesKey("device_nickname_cache")
        val LAST_SYNC_MILLIS_KEY = longPreferencesKey("last_sync_time_millis")
        val LAST_UPLOAD_ERROR_KEY = stringPreferencesKey("last_upload_error")
        val SETTINGS_DEFAULT_ENABLED_KEY = booleanPreferencesKey("settings_default_enabled")
    }

    /** Returns the device's persistent UUID, generating and storing it on first call. */
    suspend fun getOrCreateUuid(): String {
        val existing = context.dataStore.data.map { it[Keys.UUID_KEY] }.first()
        if (existing != null) return existing

        val generated = UUID.randomUUID().toString()
        context.dataStore.edit { prefs ->
            if (prefs[Keys.UUID_KEY] == null) {
                prefs[Keys.UUID_KEY] = generated
            }
        }
        return context.dataStore.data.map { it[Keys.UUID_KEY] }.first() ?: generated
    }

    val nicknameFlow: Flow<String?> = context.dataStore.data.map { it[Keys.NICKNAME_KEY] }

    suspend fun setNickname(nickname: String?) {
        context.dataStore.edit { prefs ->
            if (nickname != null) prefs[Keys.NICKNAME_KEY] = nickname else prefs.remove(Keys.NICKNAME_KEY)
        }
    }

    val lastSyncTimeMillisFlow: Flow<Long?> = context.dataStore.data.map { it[Keys.LAST_SYNC_MILLIS_KEY] }

    suspend fun setLastSyncTimeMillis(millis: Long) {
        context.dataStore.edit { prefs -> prefs[Keys.LAST_SYNC_MILLIS_KEY] = millis }
    }

    val lastUploadErrorFlow: Flow<String?> = context.dataStore.data.map { it[Keys.LAST_UPLOAD_ERROR_KEY] }

    suspend fun setLastUploadError(message: String?) {
        context.dataStore.edit { prefs ->
            if (message != null) prefs[Keys.LAST_UPLOAD_ERROR_KEY] = message else prefs.remove(Keys.LAST_UPLOAD_ERROR_KEY)
        }
    }

    /** Persists the backend's `defaultEnabled` policy so it survives process restarts until the
     *  next settings sync, instead of always falling back to a hardcoded default. */
    suspend fun getSettingsDefaultEnabled(): Boolean =
        context.dataStore.data.map { it[Keys.SETTINGS_DEFAULT_ENABLED_KEY] ?: true }.first()

    suspend fun setSettingsDefaultEnabled(value: Boolean) {
        context.dataStore.edit { prefs -> prefs[Keys.SETTINGS_DEFAULT_ENABLED_KEY] = value }
    }
}
