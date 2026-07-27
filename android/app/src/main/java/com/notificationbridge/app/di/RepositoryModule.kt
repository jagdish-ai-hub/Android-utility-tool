package com.notificationbridge.app.di

import com.notificationbridge.app.data.repository.DeviceRepository
import com.notificationbridge.app.data.repository.DeviceRepositoryImpl
import com.notificationbridge.app.data.repository.NotificationRepository
import com.notificationbridge.app.data.repository.NotificationRepositoryImpl
import com.notificationbridge.app.data.repository.SettingsRepository
import com.notificationbridge.app.data.repository.SettingsRepositoryImpl
import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {

    @Binds
    @Singleton
    abstract fun bindDeviceRepository(impl: DeviceRepositoryImpl): DeviceRepository

    @Binds
    @Singleton
    abstract fun bindNotificationRepository(impl: NotificationRepositoryImpl): NotificationRepository

    @Binds
    @Singleton
    abstract fun bindSettingsRepository(impl: SettingsRepositoryImpl): SettingsRepository
}
