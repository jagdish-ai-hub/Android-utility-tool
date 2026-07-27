package com.notificationbridge.app.data.local

import androidx.room.Database
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import com.notificationbridge.app.data.local.dao.AppSettingsCacheDao
import com.notificationbridge.app.data.local.dao.NotificationQueueDao
import com.notificationbridge.app.data.local.entity.AppSettingCacheEntity
import com.notificationbridge.app.data.local.entity.QueuedNotificationEntity

@Database(
    entities = [QueuedNotificationEntity::class, AppSettingCacheEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun notificationQueueDao(): NotificationQueueDao
    abstract fun appSettingsCacheDao(): AppSettingsCacheDao
}
