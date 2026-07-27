package com.notificationbridge.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import com.notificationbridge.app.data.local.entity.AppSettingCacheEntity

@Dao
interface AppSettingsCacheDao {

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(entities: List<AppSettingCacheEntity>)

    @Query("SELECT * FROM app_setting_cache")
    suspend fun getAll(): List<AppSettingCacheEntity>

    @Query("DELETE FROM app_setting_cache")
    suspend fun clear()

    @Transaction
    suspend fun replaceAll(entities: List<AppSettingCacheEntity>) {
        clear()
        upsertAll(entities)
    }
}
