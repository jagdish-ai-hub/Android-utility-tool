package com.notificationbridge.app.data.local

import androidx.room.TypeConverter
import com.notificationbridge.app.data.local.entity.UploadStatus

class Converters {
    @TypeConverter
    fun fromUploadStatus(value: UploadStatus): String = value.name

    @TypeConverter
    fun toUploadStatus(value: String): UploadStatus = UploadStatus.valueOf(value)
}
