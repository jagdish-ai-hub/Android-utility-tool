package com.notificationbridge.app.data.remote

import com.notificationbridge.app.data.remote.dto.IngestNotificationsRequest
import com.notificationbridge.app.data.remote.dto.IngestNotificationsResponse
import com.notificationbridge.app.data.remote.dto.RegisterDeviceRequest
import com.notificationbridge.app.data.remote.dto.RegisterDeviceResponse
import com.notificationbridge.app.data.remote.dto.SettingsResponseDto
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

interface ApiService {

    @POST("api/devices/register")
    suspend fun registerDevice(@Body request: RegisterDeviceRequest): RegisterDeviceResponse

    @POST("api/notifications")
    suspend fun uploadNotifications(@Body request: IngestNotificationsRequest): IngestNotificationsResponse

    // deviceId is resolved server-side from the X-Device-UUID header (attached by AuthInterceptor),
    // not passed here, so a spoofed query param can never leak another device's settings.
    @GET("api/settings")
    suspend fun getSettings(): SettingsResponseDto
}
