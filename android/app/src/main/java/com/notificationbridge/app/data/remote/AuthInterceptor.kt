package com.notificationbridge.app.data.remote

import com.notificationbridge.app.data.datastore.DeviceIdentityDataStore
import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.Response
import javax.inject.Inject

/**
 * Attaches the device's X-Device-UUID header to every outgoing request. Runs on OkHttp's
 * dispatcher thread pool (never the main thread), so the blocking DataStore read here is safe.
 */
class AuthInterceptor @Inject constructor(
    private val deviceIdentityDataStore: DeviceIdentityDataStore
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val uuid = runBlocking { deviceIdentityDataStore.getOrCreateUuid() }
        val request = chain.request().newBuilder()
            .addHeader("X-Device-UUID", uuid)
            .build()
        return chain.proceed(request)
    }
}
